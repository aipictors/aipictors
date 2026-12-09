import { useMutation, useQuery, useSuspenseQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { graphql } from "gql.tada"
import { ShieldIcon, ToggleRightIcon } from "lucide-react"
import React, { useContext, useEffect } from "react"
import { toast } from "sonner"
import {
  HeaderToggleIllustration,
  ListToggleIllustration,
  RatingLegend,
  RatingSettingPreview,
} from "~/components/rating-illustrations"
import { Switch } from "~/components/ui/switch"
import { AuthContext } from "~/contexts/auth-context"
import {
  setRatingToggleVisible,
  useViewerRatings,
} from "~/hooks/use-viewer-ratings"
import { Link } from "~/lib/app/locale-router"
import type { IntrospectionEnum } from "~/lib/introspection-enum"
import { SettingsSaveBar } from "~/routes/($lang).settings/components/settings-save-bar"
import {
  SettingsSection,
  SettingsSwitchRow,
} from "~/routes/($lang).settings/components/settings-section"

/**
 * 表示するコンテンツの年齢設定制限フォーム
 */
export function SettingRestrictionForm() {
  const [showR15InNormalMode, setShowR15InNormalMode] = React.useState(false)
  const [showSensitiveModeToggle, setShowSensitiveModeToggle] =
    React.useState(false)
  const [showR18GInSensitiveMode, setShowR18GInSensitiveMode] =
    React.useState(false)

  const authContext = useContext(AuthContext)
  const { t } = useLingui()

  const { data: userSetting, loading } = useQuery(userSettingQuery, {
    skip: authContext.isLoading || authContext.isNotLoggedIn,
  })

  const [updateUserSetting, { loading: isUpdatingUserSetting }] = useMutation(
    updateUserSettingMutation,
  )

  const { data: isBlurResp } = useSuspenseQuery(viewerIsBlurSensitiveImageQuery)

  const isBlurDefault = isBlurResp?.viewer?.isBlurSensitiveImage

  const [isBlur, setIsBlur] = React.useState(isBlurDefault)

  const onSave = async () => {
    // 設定に基づいてpreferenceRatingを決定
    let preferenceRating: IntrospectionEnum<"PreferenceRating"> = "G"

    if (showSensitiveModeToggle) {
      if (showR18GInSensitiveMode) {
        preferenceRating = "R18G"
      } else {
        preferenceRating = "R18"
      }
    } else {
      if (showR15InNormalMode) {
        preferenceRating = "R15"
      } else {
        preferenceRating = "G"
      }
    }

    await updateUserSetting({
      variables: {
        input: {
          preferenceRating: preferenceRating,
          isBlurSensitiveImage: isBlur,
        },
      },
    })
    toast(t`保存しました`)
  }

  useEffect(() => {
    const preferenceRating = userSetting?.userSetting?.preferenceRating

    // preferenceRatingに応じて初期値を設定
    if (preferenceRating) {
      if (preferenceRating === "G") {
        setShowR15InNormalMode(false)
        setShowSensitiveModeToggle(false)
        setShowR18GInSensitiveMode(false)
      } else if (preferenceRating === "R15") {
        setShowR15InNormalMode(true)
        setShowSensitiveModeToggle(false)
        setShowR18GInSensitiveMode(false)
      } else if (preferenceRating === "R18") {
        setShowR15InNormalMode(true) // R15は含まれると仮定
        setShowSensitiveModeToggle(true)
        setShowR18GInSensitiveMode(false)
      } else if (preferenceRating === "R18G") {
        setShowR15InNormalMode(true) // R15は含まれると仮定
        setShowSensitiveModeToggle(true)
        setShowR18GInSensitiveMode(true)
      }
    } else {
      setShowR15InNormalMode(false)
      setShowSensitiveModeToggle(false)
      setShowR18GInSensitiveMode(false)
    }

    setIsBlur(isBlurDefault)
  }, [userSetting])

  const [showHeaderRatingToggle, setShowHeaderRatingToggle] =
    React.useState(true)

  React.useEffect(() => {
    setShowHeaderRatingToggle(localStorage.getItem("hideR18Button") !== "true")
  }, [])

  const { isRatingToggleVisible } = useViewerRatings()

  return (
    <div className="space-y-4">
      <SettingsSection
        title={t`一覧に出す作品`}
        description={t`Aipictors の作品は 4 つの年齢区分に分かれています。どの区分の作品を一覧に出すかを選べます。`}
        icon={<ShieldIcon />}
      >
        <div className="space-y-4">
          <div className="space-y-2 rounded-xl border bg-muted/20 p-3">
            <RatingLegend />
            <Link
              to="/help/ratings"
              className="inline-flex min-h-6 items-center text-clear-bright-blue text-xs underline-offset-2 hover:underline"
            >
              {t`年齢区分について詳しく`} →
            </Link>
          </div>
          <div className="divide-y">
            <SettingsSwitchRow
              htmlFor="show-r15"
              title={t`R-15の作品も表示する`}
              description={
                showSensitiveModeToggle
                  ? t`R-18を見られるようにしているあいだは、R-15もいつも表示します。`
                  : t`ふだんの表示（全年齢）で、水着・下着などの軽い性的表現があるR-15の作品も一覧に出します。オフにすると全年齢の作品だけになります。`
              }
            >
              <Switch
                onCheckedChange={setShowR15InNormalMode}
                checked={showR15InNormalMode}
                id="show-r15"
                disabled={showSensitiveModeToggle} // R18 を見られるときは R15 も出す
              />
            </SettingsSwitchRow>
            <SettingsSwitchRow
              htmlFor="show-sensitive-toggle"
              title={t`R-18の作品を見られるようにする（18歳以上）`}
              description={t`ヘッダーの「全年齢／R18」で「R18」に切り替えて、成人向けの作品を見られるようになります。R-18の作品がふだんの表示に混ざることはありません。`}
            >
              <Switch
                onCheckedChange={(checked) => {
                  setShowSensitiveModeToggle(checked)
                  if (checked) {
                    // R18 を見られるようにしたら、R15 も出す
                    setShowR15InNormalMode(true)
                  } else {
                    // R18 をやめたら、R18G も出さない
                    setShowR18GInSensitiveMode(false)
                  }
                }}
                checked={showSensitiveModeToggle}
                id="show-sensitive-toggle"
              />
            </SettingsSwitchRow>
            <SettingsSwitchRow
              htmlFor="show-r18g"
              title={t`R-18Gの作品も表示する`}
              description={
                showSensitiveModeToggle
                  ? t`「R18」に切り替えたときに、流血・損壊などの強いグロテスク表現があるR-18Gの作品も一覧に出します。`
                  : t`上の「R-18の作品を見られるようにする」をオンにすると選べます。`
              }
            >
              <Switch
                onCheckedChange={setShowR18GInSensitiveMode}
                checked={showR18GInSensitiveMode}
                id="show-r18g"
                disabled={!showSensitiveModeToggle} // R18 を見られるときだけ
              />
            </SettingsSwitchRow>
          </div>
          <RatingSettingPreview
            showR15={showR15InNormalMode}
            showR18={showSensitiveModeToggle}
            showR18G={showR18GInSensitiveMode}
          />
        </div>
      </SettingsSection>

      <SettingsSection
        title={t`切り替えボタン（この端末）`}
        description={t`この端末のこのブラウザだけの設定です。切り替えるとすぐに反映されます（保存は要りません）。`}
        icon={<ToggleRightIcon />}
      >
        <div className="divide-y">
          <div className="space-y-2 pb-4">
            <SettingsSwitchRow
              htmlFor="show-header-rating-toggle"
              title={t`ヘッダーに「全年齢／R18」の切り替えを表示する`}
              description={t`画面の上の検索欄の横に出るボタンです。オフにすると出さず、いつも全年齢で表示します（R18のページを開いているときだけは、戻れるように出します）。`}
            >
              <Switch
                onCheckedChange={(checked) => {
                  // この端末だけの設定（ブラウザに保存）
                  if (checked) {
                    localStorage.removeItem("hideR18Button")
                  } else {
                    localStorage.setItem("hideR18Button", "true")
                  }
                  setShowHeaderRatingToggle(checked)
                }}
                checked={showHeaderRatingToggle}
                id="show-header-rating-toggle"
              />
            </SettingsSwitchRow>
            <HeaderToggleIllustration isVisible={showHeaderRatingToggle} />
          </div>
          <div className="space-y-2 pt-2">
            <SettingsSwitchRow
              htmlFor="show-list-rating-toggle"
              title={t`作品一覧に「R-15」「R18G」ボタンを表示する`}
              description={t`新着・おすすめなどの一覧の上に出るボタンです。押すとその場でR-15（R18の表示ではR-18G）の作品を出したり隠したりできます。オフにするとボタンを出さず、いつも上の「一覧に出す作品」の設定どおりに表示します。`}
            >
              <Switch
                onCheckedChange={setRatingToggleVisible}
                checked={isRatingToggleVisible}
                id="show-list-rating-toggle"
              />
            </SettingsSwitchRow>
            <ListToggleIllustration isVisible={isRatingToggleVisible} />
          </div>
        </div>
      </SettingsSection>

      <SettingsSaveBar
        isSaving={isUpdatingUserSetting}
        onSave={() => void onSave()}
      />
    </div>
  )
}

const userSettingQuery = graphql(`
  query UserSetting {
    userSetting {
      id
      userId
      preferenceRating
    }
  }
`)

const viewerIsBlurSensitiveImageQuery = graphql(`
  query ViewerIsBlurSensitiveImage {
    viewer {
      id
      isBlurSensitiveImage
    }
  }
`)

const updateUserSettingMutation = graphql(`
  mutation UpdateUserSetting($input: UpdateUserSettingInput!) {
    updateUserSetting(input: $input) {
      id
      preferenceRating
    }
  }
`)
