import { toDisplayErrorMessage } from "~/utils/localized-error-message"
import { useLingui } from "@lingui/react/macro"
import { markCheckoutStarted } from "~/utils/checkout-recovery-storage"
import { PassPlanList } from "~/routes/($lang)._main.plus._index/components/pass-plan-list"
import { graphql } from "gql.tada"
import { useMutation } from "@apollo/client/index"
import { toast } from "sonner"
import { getAnalytics, logEvent } from "firebase/analytics"
import { config } from "~/config"
import type { IntrospectionEnum } from "~/lib/introspection-enum"
import { AuthContext } from "~/contexts/auth-context"
import { useContext } from "react"
import { Link } from "~/lib/app/locale-router"
import { PlusNoteList } from "~/routes/($lang)._main.plus._index/components/plus-note-list"
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbSeparator,
} from "~/components/ui/breadcrumb"

/**
 * 画像生成についての説明
 */
export function PlanPage() {
  const authContext = useContext(AuthContext)
  const { t } = useLingui()

  const [mutation, { loading: isLoading }] = useMutation(
    createPassCheckoutSessionMutation,
  )

  const onSelect = async (passType: IntrospectionEnum<"PassType">) => {
    try {
      logEvent(getAnalytics(), config.logEvent.select_item, {
        item_list_id: passType,
        items: [{ item_id: passType, item_name: passType }],
      })
      const result = await mutation({
        variables: { input: { passType: passType } },
      })
      const pageURL = result.data?.createPassCheckoutSession ?? null
      if (pageURL === null) {
        toast(t`セッションの作成に失敗しました。`)
        return
      }
      markCheckoutStarted()
      window.location.assign(pageURL)
    } catch (error) {
      if (error instanceof Error) {
        toast(toDisplayErrorMessage(error))
      }
    }
  }

  return (
    <div className="container relative m-auto flex flex-col space-y-8">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/generation">{t`生成トップ`}</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink href="/generation/about">
              {t`生成機能について`}
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink href="/generation/plans">
              {t({ message: `プラン`, context: "Plans" })}
            </BreadcrumbLink>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <div className="space-y-1">
        <h1 className="font-bold text-2xl">{t`画像生成のプラン`}</h1>
        <p className="text-muted-foreground text-sm">
          {t`無料は毎日10枚まで。ライト月額480円・スタンダード月額1,980円・プレミアム月額3,980円は1回4枚、1日最大200枚まで生成できます。`}
        </p>
      </div>
      <PassPlanList
        showUpgradePlansOnly={false}
        hideSubmitButton={!authContext.userId}
        onSelect={onSelect}
        isLoading={false}
      />
      <PlusNoteList />
      <div className="flex justify-center gap-x-2 py-4">
        <Link to="/generation/terms">{t`利用規約`}</Link>
        <Link to="/specified-commercial-transaction-act">
          {t`特定商取引法に基づく表記`}
        </Link>
      </div>
    </div>
  )
}

const createPassCheckoutSessionMutation = graphql(
  `mutation CreatePassCheckoutSession($input: CreatePassCheckoutSessionInput!) {
    createPassCheckoutSession(input: $input)
  }`,
)
