import { expect, test } from "bun:test"
import {
  findScene3dDepthGuide,
  setScene3dDepthGuide,
} from "~/routes/($lang).generation._index/utils/scene-3d-depth-guide"

test("ControlNet の画像が決定した骨格のままのときだけ、奥行きを添える", () => {
  setScene3dDepthGuide({
    poseImageDataUrl: "data:pose",
    depthImageDataUrl: "data:depth",
  })
  expect(findScene3dDepthGuide("data:pose")?.depthImageDataUrl).toBe(
    "data:depth",
  )
  expect(findScene3dDepthGuide("data:other")).toBeNull()
  expect(findScene3dDepthGuide(null)).toBeNull()
  setScene3dDepthGuide(null)
  expect(findScene3dDepthGuide("data:pose")).toBeNull()
})
