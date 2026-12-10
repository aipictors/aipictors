import { GenerationModeSwitch } from "~/routes/($lang).generation._index/components/generation-mode-switch"
import { GenerationAiComposeBar } from "~/routes/($lang).generation_.studio/components/studio-ai-compose"
import { useQuery } from "@apollo/client/index"
import { PrefetchPageLinks, useLocation } from "@remix-run/react"
import { graphql } from "gql.tada"
import { jwtDecode } from "jwt-decode"
import { useCallback, useContext, useEffect, useRef, useState } from "react"
import text from "~/assets/terms.md?raw"
import { AppLoadingPage } from "~/components/app/app-loading-page"
import { CheckoutRecoveryDialog } from "~/components/checkout-recovery-dialog"
import { AuthContext } from "~/contexts/auth-context"
import { toLocalePathname, useNavigate } from "~/lib/app/locale-router"
import { GenerationAdvertisementView } from "~/routes/($lang).generation._index/components/advertisement-view/generation-advertisement-view"
import { GenerationConfigView } from "~/routes/($lang).generation._index/components/config-view/generation-config-view"
import { GenerationStylesSection } from "~/routes/($lang).generation._index/components/config-view/generation-styles-section"
import { GenerationFormFooter } from "~/routes/($lang).generation._index/components/generation-form-footer"
import { GenerationMemberFirstUseHint } from "~/routes/($lang).generation._index/components/generation-member-first-use-hint"
import { GenerationPerkFromUrl } from "~/routes/($lang).generation._index/components/generation-perk-from-url"
import { GenerationCoinHistoryTab } from "~/routes/($lang).generation._index/components/generation-side-tabs-view/generation-coin-history-tab"
import { GenerationLogsTab } from "~/routes/($lang).generation._index/components/generation-side-tabs-view/generation-logs-tab"
import { GenerationSideTabsView } from "~/routes/($lang).generation._index/components/generation-side-tabs-view/generation-side-tabs-view"
import { GenerationStyleFromUrl } from "~/routes/($lang).generation._index/components/generation-style-from-url"
import { GenerationUserModelFromUrl } from "~/routes/($lang).generation._index/components/generation-user-model-from-url"
import { GenerationAsideView } from "~/routes/($lang).generation._index/components/generation-view/generation-aside-view"
import { GenerationHeaderView } from "~/routes/($lang).generation._index/components/generation-view/generation-header-view"
import { GenerationMainView } from "~/routes/($lang).generation._index/components/generation-view/generation-main-view"
import { GenerationMobileView } from "~/routes/($lang).generation._index/components/generation-view/generation-mobile-view"
import { GenerationSettingsColumn } from "~/routes/($lang).generation._index/components/generation-view/generation-settings-column"
import { GenerationSettingsPanel } from "~/routes/($lang).generation._index/components/generation-view/generation-settings-panel"
import { GenerationThreeColumnView } from "~/routes/($lang).generation._index/components/generation-view/generation-three-column-view"
import { GenerationView } from "~/routes/($lang).generation._index/components/generation-view/generation-view"
import { GenerationNegativePromptView } from "~/routes/($lang).generation._index/components/negative-prompt-view/generation-negative-prompt-view"
import { GenerationMobilePromptCard } from "~/routes/($lang).generation._index/components/prompt-view/generation-mobile-prompt-card"
import { GenerationMobilePromptComposer } from "~/routes/($lang).generation._index/components/prompt-view/generation-mobile-prompt-composer"
import { GenerationPromptComposer } from "~/routes/($lang).generation._index/components/prompt-view/generation-prompt-composer"
import { GenerationPromptView } from "~/routes/($lang).generation._index/components/prompt-view/generation-prompt-view"
import { SettingLanguageUsedForPromptView } from "~/routes/($lang).generation._index/components/setting-language-used-for-prompt-view/setting-language-used-for-prompt-view"
import { GenerationEntrySkeleton } from "~/routes/($lang).generation._index/components/simple-entry/generation-simple-entry"
import { GenerationSubmissionView } from "~/routes/($lang).generation._index/components/submission-view/generation-submit-view"
import { GenerationCommunicationView } from "~/routes/($lang).generation._index/components/task-view/generation-communication-view"
import { GenerationLinksView } from "~/routes/($lang).generation._index/components/task-view/generation-links-view"
import { GenerationTaskDetailsView } from "~/routes/($lang).generation._index/components/task-view/generation-task-details-view"
import { GenerationTaskListView } from "~/routes/($lang).generation._index/components/task-view/generation-task-list-view"
import { GenerationWorkListModelView } from "~/routes/($lang).generation._index/components/task-view/generation-works-from-model-view"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import { useGenerationEntryMode } from "~/routes/($lang).generation._index/hooks/use-generation-entry-mode"
import { getUserToken } from "~/utils/get-user-token"
import { getPathLocale } from "~/utils/locale-path"
import { setUserToken } from "~/utils/set-user-token"

type Props = {
  /**
   * PC の画面構成
   * - classic: 左にプロンプト・設定、右に結果（/generation）
   * - threeColumn: 左メニュー / 中央 結果・入力 / 右 設定（/generation/3panel で試してもらう）
   */
  layout: "classic" | "threeColumn"
  /**
   * はじめての人（未ログイン・生成履歴 0 件）を /generation/home に案内するか
   */
  withEntry: boolean
}

/**
 * 画像生成の画面（/generation と /generation/3panel で使う）
 */
export function GenerationPage(props: Props) {
  const authContext = useContext(AuthContext)
  const [rating, setRating] = useState(-1)

  const [protect, setProtect] = useState(-1)

  const generationSubmitRef = useRef<(() => Promise<unknown>) | null>(null)
  const [submitButtonTarget, setSubmitButtonTarget] =
    useState<HTMLDivElement | null>(null)
  const pendingRerollRef = useRef(false)
  const registerGenerationSubmit = useCallback(
    (submit: (() => Promise<unknown>) | null) => {
      generationSubmitRef.current = submit
      if (submit && pendingRerollRef.current) {
        pendingRerollRef.current = false
        void submit()
      }
    },
    [],
  )
  const rerollGeneration = useCallback(() => {
    const submit = generationSubmitRef.current
    if (submit) {
      void submit()
    } else {
      pendingRerollRef.current = true
    }
  }, [])

  const [isEditMode, toggleEditMode] = useState(false)

  const { data: token } = useQuery(ViewerTokenQuery, {
    skip: authContext.isLoading || authContext.isNotLoggedIn,
    fetchPolicy: "cache-and-network",
  })

  const localStorageUserToken = getUserToken()

  const viewerUserToken = token?.viewer?.token

  const context = useGenerationContext()

  const [isHydrated, setIsHydrated] = useState(false)

  useEffect(() => {
    setIsHydrated(true)
  }, [])

  useEffect(() => {
    if (localStorageUserToken !== null) {
      const decoded = jwtDecode(localStorageUserToken)
      // 期限が切れてたら、新しいトークンをセット
      if (decoded.exp && decoded.exp < Date.now() / 1000 && viewerUserToken) {
        context.changeCurrentUserToken(viewerUserToken)
        setUserToken(viewerUserToken)
      } else {
        context.changeCurrentUserToken(localStorageUserToken)
      }
    } else if (viewerUserToken) {
      context.changeCurrentUserToken(viewerUserToken)
      setUserToken(viewerUserToken)
    }
  }, [localStorageUserToken, viewerUserToken, context.config.page])

  useEffect(() => {
    context.resetImageInputSetting()
  }, [])

  // はじめての人（未ログイン・生成履歴 0 件）は、プロンプトと作例だけの /generation/home へ
  const entry = useGenerationEntryMode({ enabled: props.withEntry })

  const aside = (
    <GenerationAsideView
      advertisement={<GenerationAdvertisementView />}
      taskList={
        <GenerationTaskListView
          rating={rating}
          protect={protect}
          isEditMode={isEditMode}
          setRating={setRating}
          setProtect={setProtect}
          toggleEditMode={toggleEditMode}
          currentUserToken={context.config.currentUserToken ?? ""}
        />
      }
      taskDetails={<GenerationTaskDetailsView />}
      workListFromModel={<GenerationWorkListModelView />}
      communication={<GenerationCommunicationView />}
      links={<GenerationLinksView />}
      logs={<GenerationLogsTab />}
      coinHistory={<GenerationCoinHistoryTab />}
    />
  )

  return (
    <>
      {/* PC とスマホで構成が違い、保存した状態（localStorage）でも中身が変わるので、サーバーとの一致が取れない。
          ブラウザに来てから 1 回だけ描く（以前はスマホ用の HTML を出してから React が全部描き直していた） */}
      {!isHydrated ? (
        <AppLoadingPage />
      ) : entry.mode === "loading" ? (
        <>
          <GenerationEntrySkeleton />
          {/* はじめての人かどうか調べている間に、移る先（/generation/home）の JS と作例を先に読んでおく */}
          {props.withEntry ? <GenerationHomePrefetch /> : null}
        </>
      ) : entry.mode === "simple" ? (
        <GenerationHomeRedirect />
      ) : (
        <>
          <GenerationUserModelFromUrl />
          <GenerationStyleFromUrl />
          {props.withEntry ? (
            // スマホは下の入力カードと同じ横幅（外側 px-4 ＋ px-3）、PC は真ん中に説明つきで
            <div className="px-3 pt-1 pb-1 md:flex md:flex-col md:items-center md:px-0">
              <GenerationModeSwitch
                current="text"
                isCompact
                className="md:max-w-3xl"
              />
              {/* 文章から構図（3D シーン）を作って 3Dスタジオを開く */}
              <GenerationAiComposeBar className="mt-1.5 md:max-w-3xl" />
            </div>
          ) : null}
          {/* 決済のあと: プランで使えるようになった機能を選んだ状態にする（?perk=） */}
          <GenerationPerkFromUrl />
          {/* 契約から 3 日たっても生成していない人に一度だけ（トーストなので配置は変えない） */}
          <GenerationMemberFirstUseHint />
          {/* 決済を途中でやめた人への「お手続きの続き」（ダイアログなので配置は変えない） */}
          <CheckoutRecoveryDialog source="generation" />
          <GenerationView
            threeColumn={
              props.layout === "threeColumn" ? (
                <GenerationThreeColumnView
                  onReroll={rerollGeneration}
                  promptEditor={
                    <GenerationPromptComposer
                      showGenerateButton={false}
                      onSubmitButtonTargetChange={setSubmitButtonTarget}
                    />
                  }
                  negativePromptEditor={<GenerationNegativePromptView />}
                  history={aside}
                  taskDetails={
                    <GenerationTaskDetailsView onReroll={rerollGeneration} />
                  }
                  submission={
                    <GenerationSubmissionView
                      termsText={text}
                      centerSubmitButton
                      isComposerSubmit
                      submitButtonTarget={submitButtonTarget}
                      onReadyToSubmit={registerGenerationSubmit}
                    />
                  }
                  panel={
                    <GenerationSettingsPanel
                      model={<GenerationConfigView part="model" />}
                      styles={<GenerationStylesSection />}
                      settings={<GenerationConfigView part="settings" />}
                    />
                  }
                />
              ) : undefined
            }
            settings={
              <GenerationSettingsColumn
                promptEditor={<GenerationPromptComposer />}
                negativePromptEditor={<GenerationNegativePromptView />}
                config={<GenerationConfigView isStacked />}
                submission={<GenerationSubmissionView termsText={text} />}
              />
            }
            header={
              <GenerationHeaderView
                submission={
                  <GenerationSubmissionView
                    termsText={text}
                    composer={<GenerationMobilePromptComposer />}
                  />
                }
              />
            }
            main={
              <GenerationMainView
                config={<GenerationConfigView isStacked />}
                settingLanguageUsedForPromptView={
                  <SettingLanguageUsedForPromptView />
                }
                promptEditor={<GenerationPromptView />}
                negativePromptEditor={<GenerationNegativePromptView />}
                mobilePromptEditor={<GenerationMobilePromptCard />}
                taskDetails={<GenerationTaskDetailsView />}
                submissionView={
                  <GenerationHeaderView
                    submission={<GenerationSubmissionView termsText={text} />}
                  />
                }
              />
            }
            asideHeader={<GenerationSideTabsView />}
            aside={aside}
            mobile={
              <GenerationMobileView
                form={
                  <GenerationConfigView
                    isMobileCards
                    promptCard={<GenerationMobilePromptCard />}
                  />
                }
                history={aside}
                submission={
                  <GenerationSubmissionView
                    termsText={text}
                    composer={<GenerationMobilePromptComposer />}
                  />
                }
                footer={<GenerationFormFooter />}
                coinHistory={<GenerationCoinHistoryTab />}
              />
            }
            menu={<GenerationConfigView />}
            footer={<GenerationFormFooter />}
          />
        </>
      )}
    </>
  )
}

function GenerationHomePrefetch() {
  const { pathname } = useLocation()
  return (
    <PrefetchPageLinks
      page={toLocalePathname(getPathLocale(pathname), "/generation/home")}
    />
  )
}

/**
 * はじめての人を /generation/home に移す（URL のパラメータは詳細画面で使うので、ここに来るときは無い）
 */
function GenerationHomeRedirect() {
  const navigate = useNavigate()

  useEffect(() => {
    navigate("/generation/home", { replace: true })
  }, [])

  return <GenerationEntrySkeleton />
}

const ViewerTokenQuery = graphql(
  `query ViewerTokenQuery {
    viewer {
      id
      token
    }
  }`,
)
