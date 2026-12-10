import { Vector3 } from "three"
import {
  computeSkeleton,
  type Pose,
  type PoseJoint,
  type ScenePerson,
} from "~/routes/($lang).generation._index/utils/scene-3d"
import type { StudioPersonLayer } from "~/routes/($lang).generation_.studio/utils/studio-state"
import {
  clampJointRotation,
  studioJointLimits,
} from "~/routes/($lang).generation_.studio/utils/studio-joint-limits"

/** 手足（腕 2 本・脚 2 本）。先（手首・足首）を目標に付けて、ひじ・ひざの向き（pole）を指定できる */
export type StudioLimb = "rightArm" | "leftArm" | "rightLeg" | "leftLeg"

export const studioLimbs: StudioLimb[] = [
  "rightArm",
  "leftArm",
  "rightLeg",
  "leftLeg",
]

const limbInfo = (limb: StudioLimb) => {
  const isLeg = limb.endsWith("Leg")
  const isRight = limb.startsWith("right")
  const upper =
    `${isRight ? "right" : "left"}${isLeg ? "UpperLeg" : "UpperArm"}` as PoseJoint
  const lower =
    `${isRight ? "right" : "left"}${isLeg ? "LowerLeg" : "LowerArm"}` as PoseJoint
  // OpenPose の点の番号（付け根・ひじひざ・手首足首）
  const index = isLeg
    ? isRight
      ? [8, 9, 10]
      : [11, 12, 13]
    : isRight
      ? [2, 3, 4]
      : [5, 6, 7]
  return {
    isLeg,
    upper,
    lower,
    root: index[0],
    mid: index[1],
    end: index[2],
    /** 体の右側が -1、左側が +1（人形の x 軸）。外側へ向かう向き */
    side: isRight ? -1 : 1,
  }
}

const deg = Math.PI / 180

const poseWith = (
  pose: Pose,
  upper: PoseJoint,
  lower: PoseJoint,
  values: number[],
): Pose => ({
  ...pose,
  [upper]: clampJointRotation(upper, {
    pitch: values[0],
    roll: values[1],
    yaw: values[2],
  }),
  [lower]: clampJointRotation(lower, {
    pitch: values[3],
    roll: pose[lower].roll,
    yaw: pose[lower].yaw,
  }),
})

const limbPoints = (person: ScenePerson, limb: StudioLimb) => {
  const info = limbInfo(limb)
  const skeleton = computeSkeleton(person)
  const k = skeleton.keypoints
  // 骨盤からの相対（床に合わせる上下のずれが消える）
  const rel = (point: Vector3) => point.clone().sub(skeleton.pelvis)
  return {
    info,
    root: rel(k[info.root]),
    mid: rel(k[info.mid]),
    end: rel(k[info.end]),
  }
}

/** 骨盤から見た手足の先の位置（メートル、世界の向き） */
export const findLimbEnd = (person: ScenePerson, limb: StudioLimb): Vector3 =>
  limbPoints(person, limb).end

/** 付け根→先の線から、ひじ・ひざがどちらへ出ているか（線に直角な成分の単位ベクトル） */
const bendDirection = (root: Vector3, mid: Vector3, end: Vector3) => {
  const chord = end.clone().sub(root)
  const length = chord.length()
  if (length < 1e-6) return new Vector3(0, 0, 1)
  const axis = chord.clone().divideScalar(length)
  const offset = mid.clone().sub(root)
  const perp = offset.sub(axis.clone().multiplyScalar(offset.dot(axis)))
  return perp.lengthSq() < 1e-10 ? null : perp.normalize()
}

/** ひじ・ひざを向ける「ふつう」の向き（脚は正面、腕は後ろ）。体の向きに合わせる */
const naturalPole = (person: ScenePerson, limb: StudioLimb) => {
  const info = limbInfo(limb)
  const yaw = person.yaw * deg
  const forward = new Vector3(Math.sin(yaw), 0, Math.cos(yaw))
  const right = new Vector3(Math.cos(yaw), 0, -Math.sin(yaw))
  // 人形の +x（左）は yaw 0 のとき世界の +x
  const outward = right.multiplyScalar(info.side)
  return info.isLeg
    ? forward
    : forward.multiplyScalar(-1).add(outward.clone().multiplyScalar(0.4))
}

/**
 * 手足の先（骨盤から見た位置 target）へ手首・足首を付ける。pole があればひじ・ひざをその向きへ曲げる。
 * 2 ボーン IK を数値で解く（Levenberg–Marquardt。関節の可動域に収める）。届かないときは届く所までのばす
 */
export const solveLimb = (
  person: ScenePerson,
  limb: StudioLimb,
  target: Vector3,
  pole: Vector3 | null = null,
  poleWeight = 0.15,
): Pose => {
  const info = limbInfo(limb)
  const scale = person.height / 1.6
  const evaluate = (values: number[]) => {
    const pose = poseWith(person.pose, info.upper, info.lower, values)
    const points = limbPoints({ ...person, pose }, limb)
    const residual = [
      ...points.end.clone().sub(target).divideScalar(scale).toArray(),
    ]
    if (pole !== null) {
      const dir = bendDirection(points.root, points.mid, points.end)
      const chord = points.end.clone().sub(points.root).normalize()
      const want = pole
        .clone()
        .sub(chord.clone().multiplyScalar(pole.dot(chord)))
      if (dir !== null && want.lengthSq() > 1e-8) {
        want.normalize()
        residual.push(
          ...dir.clone().sub(want).multiplyScalar(poleWeight).toArray(),
        )
      } else residual.push(0, 0, 0)
    }
    return { pose, residual }
  }
  const dimension = 4
  const cost = (residual: number[]) =>
    residual.reduce((sum, value) => sum + value * value, 0)
  const run = (start: number[]) => {
    let values = start
    let current = evaluate(values)
    let lambda = 0.01
    for (let iteration = 0; iteration < 80; iteration += 1) {
      const base = cost(current.residual)
      if (base < 1e-9) break
      // 数値ヤコビアン
      const jacobian: number[][] = []
      for (let column = 0; column < dimension; column += 1) {
        const shifted = [...values]
        shifted[column] += 0.5
        const next = evaluate(shifted)
        jacobian.push(
          next.residual.map(
            (value, row) => (value - current.residual[row]) / 0.5,
          ),
        )
      }
      const normal = Array.from({ length: dimension }, () =>
        new Array<number>(dimension).fill(0),
      )
      const gradient = new Array<number>(dimension).fill(0)
      for (let a = 0; a < dimension; a += 1) {
        for (let b = 0; b < dimension; b += 1) {
          normal[a][b] = jacobian[a].reduce(
            (sum, value, row) => sum + value * jacobian[b][row],
            0,
          )
        }
        gradient[a] = jacobian[a].reduce(
          (sum, value, row) => sum + value * current.residual[row],
          0,
        )
      }
      let improved = false
      for (let attempt = 0; attempt < 8; attempt += 1) {
        const matrix = normal.map((row, a) =>
          row.map((value, b) =>
            a === b ? value * (1 + lambda) + 1e-9 : value,
          ),
        )
        const step = solveLinear(
          matrix,
          gradient.map((value) => -value),
        )
        if (step === null) {
          lambda *= 10
          continue
        }
        const trial = evaluate(values.map((value, i) => value + step[i]))
        if (cost(trial.residual) < base) {
          values = [
            trial.pose[info.upper].pitch,
            trial.pose[info.upper].roll,
            trial.pose[info.upper].yaw,
            trial.pose[info.lower].pitch,
          ]
          current = trial
          lambda = Math.max(1e-4, lambda / 3)
          improved = true
          break
        }
        lambda *= 4
      }
      if (!improved) break
    }
    return { ...current, cost: cost(current.residual) }
  }
  const start = [
    person.pose[info.upper].pitch,
    person.pose[info.upper].roll,
    person.pose[info.upper].yaw,
    person.pose[info.lower].pitch,
  ]
  // まっすぐに伸びた手足は曲げても先が動かない（特異点）ので、少し曲げた形からも解いて良い方を取る
  const bendSign = studioJointLimits[info.lower].pitch.max > 20 ? 1 : -1
  const bent = [...start]
  if (Math.abs(bent[3]) < 15) bent[3] = bendSign * 25
  const first = run(start)
  const second = run(bent)
  return (second.cost < first.cost ? second : first).pose
}

/** n 元連立一次式（ガウスの消去法）。解けなければ null */
const solveLinear = (matrix: number[][], vector: number[]): number[] | null => {
  const n = vector.length
  const a = matrix.map((row, i) => [...row, vector[i]])
  for (let column = 0; column < n; column += 1) {
    let pivot = column
    for (let row = column + 1; row < n; row += 1) {
      if (Math.abs(a[row][column]) > Math.abs(a[pivot][column])) pivot = row
    }
    if (Math.abs(a[pivot][column]) < 1e-12) return null
    ;[a[column], a[pivot]] = [a[pivot], a[column]]
    for (let row = column + 1; row < n; row += 1) {
      const factor = a[row][column] / a[column][column]
      for (let k = column; k <= n; k += 1) a[row][k] -= factor * a[column][k]
    }
  }
  const result = new Array<number>(n).fill(0)
  for (let row = n - 1; row >= 0; row -= 1) {
    let sum = a[row][n]
    for (let k = row + 1; k < n; k += 1) sum -= a[row][k] * result[k]
    result[row] = sum / a[row][row]
  }
  return result
}

/**
 * 腰を動かす。足は床（今の位置）に付けたまま、骨盤を delta（世界の向き、メートル）動かす。
 * 返す dx/dz は人物の位置に足す分（水平の動き）、pose は足を付け直したポーズ。
 * 上下は足に対する骨盤の高さが変わる（下げる＝しゃがむ）
 */
export const moveHip = (
  person: ScenePerson,
  delta: Vector3,
  options: { keepFeet?: boolean } = {},
): { pose: Pose; dx: number; dz: number } => {
  const keepFeet = options.keepFeet ?? true
  const next = { ...person, x: person.x + delta.x, z: person.z + delta.z }
  if (!keepFeet) return { pose: person.pose, dx: delta.x, dz: delta.z }
  let pose = person.pose
  for (const limb of ["rightLeg", "leftLeg"] as const) {
    const before = limbPoints(person, limb)
    // 先は元の世界の位置のまま: 骨盤が delta 動いたぶん相対の位置が逆に動く
    const target = before.end.clone().sub(delta)
    pose = solveLimb({ ...next, pose }, limb, target, naturalPole(person, limb))
  }
  return { pose, dx: delta.x, dz: delta.z }
}

/** 足を床に付けたまま腰を drop メートル下げる（負は上げる）。しゃがむ */
export const crouch = (person: ScenePerson, drop: number): Pose =>
  moveHip(person, new Vector3(0, -drop, 0), { keepFeet: true }).pose

/** 今の骨盤の高さ（床から、メートル） */
export const findHipHeight = (person: ScenePerson): number =>
  computeSkeleton(person).pelvis.y

/** ひじ・ひざの向きを、ふつうの向きから見て何度回したか（度。外向きが +） */
export const findPoleAngle = (
  person: ScenePerson,
  limb: StudioLimb,
): number => {
  const { info, root, mid, end } = limbPoints(person, limb)
  const dir = bendDirection(root, mid, end)
  if (dir === null) return 0
  const chord = end.clone().sub(root).normalize()
  const natural = bendDirection(
    root,
    root.clone().add(naturalPole(person, limb)),
    end,
  )
  if (natural === null) return 0
  const outward = naturalOutward(person, info.side)
  const angle = signedAngle(natural, dir, chord)
  // 外向きへ回る向きを + にそろえる
  const probe = rotateAround(natural, chord, 10 * deg)
  const sign = probe.sub(natural).dot(outward) >= 0 ? 1 : -1
  return Math.round((angle / deg) * sign)
}

const naturalOutward = (person: ScenePerson, side: number) => {
  const yaw = person.yaw * deg
  return new Vector3(Math.cos(yaw), 0, -Math.sin(yaw)).multiplyScalar(side)
}

const rotateAround = (vector: Vector3, axis: Vector3, angle: number) =>
  vector.clone().applyAxisAngle(axis, angle)

const signedAngle = (from: Vector3, to: Vector3, axis: Vector3) => {
  const cross = from.clone().cross(to)
  return Math.atan2(cross.dot(axis), from.dot(to))
}

/** ひじ・ひざの向きを指定する（先の位置は変えない）。angle は「ふつうの向き」から外向きに回す度 */
export const setPoleAngle = (
  person: ScenePerson,
  limb: StudioLimb,
  angle: number,
): Pose => {
  const { info, root, end } = limbPoints(person, limb)
  const chord = end.clone().sub(root)
  if (chord.lengthSq() < 1e-8) return person.pose
  const axis = chord.clone().normalize()
  const natural = bendDirection(
    root,
    root.clone().add(naturalPole(person, limb)),
    end,
  )
  if (natural === null) return person.pose
  const outward = naturalOutward(person, info.side)
  const probe = rotateAround(natural, axis, 10 * deg)
  const sign = probe.sub(natural).dot(outward) >= 0 ? 1 : -1
  const pole = rotateAround(natural, axis, angle * deg * sign)
  return solveLimb(person, limb, end, pole, 0.4)
}

// ---------- 人物のレイヤーに当てる ----------

/** 人物のレイヤーを、骨格の計算（scene-3d の computeSkeleton）に渡す形にする */
export const toIkPerson = (layer: StudioPersonLayer): ScenePerson => ({
  id: layer.id,
  x: layer.transform.position.x,
  z: layer.transform.position.z,
  yaw: layer.transform.rotation.y,
  height: layer.height * layer.transform.scale.y,
  pose: layer.pose,
})

/** 腰を世界の向きに delta（メートル）動かす。足を床に付けたままにする設定（無ければ付ける）なら足を付け直す */
export const moveLayerHip = (
  layer: StudioPersonLayer,
  delta: { x: number; y: number; z: number },
): StudioPersonLayer => {
  const result = moveHip(
    toIkPerson(layer),
    new Vector3(delta.x, delta.y, delta.z),
    {
      keepFeet: layer.poseOptions?.groundFeet !== false,
    },
  )
  return {
    ...layer,
    pose: result.pose,
    transform: {
      ...layer.transform,
      position: {
        ...layer.transform.position,
        x: layer.transform.position.x + result.dx,
        z: layer.transform.position.z + result.dz,
      },
    },
  }
}

/** 足を床に付けたまま腰の高さを今から drop メートル下げる（負で上げる） */
export const crouchLayer = (
  layer: StudioPersonLayer,
  drop: number,
): StudioPersonLayer => ({
  ...layer,
  pose: crouch(toIkPerson(layer), drop),
})

/** ひじ・ひざの向きを指定する */
export const setLayerPole = (
  layer: StudioPersonLayer,
  limb: StudioLimb,
  angle: number,
): StudioPersonLayer => ({
  ...layer,
  pose: setPoleAngle(toIkPerson(layer), limb, angle),
})
