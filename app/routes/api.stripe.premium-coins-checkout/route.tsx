import type { ActionFunctionArgs } from "@remix-run/cloudflare"
import { number, object, optional, safeParse, string } from "valibot"
import { verifyViewerFromGraphQL } from "~/lib/server/auth.server"
import { getServerEnvValue } from "~/lib/server/env.server"
import {
  callAipictorsApi,
  passUnknownResponse,
} from "~/lib/server/viewer-api-route.server"
import {
  calcOfferBonusCoins,
  calcSalePriceYen,
  type PremiumCoinOffer,
} from "~/lib/premium-coins"
import {
  calcBonusCoins,
  calcCampaignBonusCoins,
  calcCustomPriceYen,
  MIN_CUSTOM_COINS,
  PREMIUM_COIN_PACKAGES,
  parsePremiumCoinPackageId,
} from "~/lib/server/premium-coins.server"
import { getCheckoutLocale } from "~/lib/server/checkout-locale.server"
import { toJsonResponse } from "~/lib/server/json-response.server"
import { fetchWithTimeout } from "~/lib/server/fetch-with-timeout.server"

const postStripeForm = async (secretKey: string, params: URLSearchParams) => {
  const response = await fetchWithTimeout(
    "https://api.stripe.com/v1/checkout/sessions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params,
    },
  )

  return response.json()
}

const createPremiumCoinCheckoutDirect = async (props: {
  secretKey: string
  origin: string
  userId: string
  coins: number
  bonusCoins: number
  priceYen: number
  successPath?: string
  cancelPath?: string
}) => {
  const coins = Math.max(0, Math.floor(props.coins))
  const bonusCoins = Math.max(0, Math.floor(props.bonusCoins))
  const totalCoins = coins + bonusCoins
  const priceYen = Math.max(0, Math.floor(props.priceYen))

  const params = new URLSearchParams()
  params.set("mode", "payment")
  const successUrl = new URL(
    props.successPath ?? "/settings/points",
    props.origin,
  )
  successUrl.searchParams.set("checkout", "premium-success")
  // Keep Stripe placeholder unescaped so Stripe can substitute the real session id.
  const successUrlWithSessionId = `${successUrl.toString()}&session_id={CHECKOUT_SESSION_ID}`

  const cancelUrl = new URL(
    props.cancelPath ?? "/settings/points",
    props.origin,
  )
  cancelUrl.searchParams.set("checkout", "premium-cancel")

  params.set("success_url", successUrlWithSessionId)
  params.set("cancel_url", cancelUrl.toString())
  params.set("client_reference_id", props.userId)
  params.set("line_items[0][quantity]", "1")
  params.set("line_items[0][price_data][currency]", "jpy")
  params.set("line_items[0][price_data][unit_amount]", String(priceYen))
  params.set(
    "line_items[0][price_data][product_data][name]",
    `Aipictors Premium Coins ${totalCoins}`,
  )
  params.set("metadata[kind]", "premium_coins")
  params.set("metadata[user_id]", props.userId)
  params.set("metadata[coins]", String(coins))
  params.set("metadata[bonus_coins]", String(bonusCoins))
  params.set("metadata[total_coins]", String(totalCoins))
  params.set("metadata[price_yen]", String(priceYen))
  params.set("payment_intent_data[metadata][kind]", "premium_coins")
  params.set("payment_intent_data[metadata][user_id]", props.userId)
  params.set("payment_intent_data[metadata][coins]", String(coins))
  params.set("payment_intent_data[metadata][bonus_coins]", String(bonusCoins))
  params.set("payment_intent_data[metadata][total_coins]", String(totalCoins))
  params.set("payment_intent_data[metadata][price_yen]", String(priceYen))

  return postStripeForm(props.secretKey, params)
}

const getLocalEnvFileValue = async (key: string) => {
  if (typeof process === "undefined") {
    return null
  }

  try {
    const [{ readFile }, { resolve }] = await Promise.all([
      import("node:fs/promises"),
      import("node:path"),
    ])

    const envText = await readFile(
      resolve(process.cwd(), "../aipictors-system/.env"),
      "utf8",
    )

    const line = envText
      .split(/\r?\n/u)
      .find((entry) => entry.startsWith(`${key}=`))

    if (!line) {
      return null
    }

    const value = line.slice(key.length + 1).trim()
    return value.replace(/^['"]|['"]$/gu, "") || null
  } catch {
    return null
  }
}

const getStripeSecretKey = async (context: ActionFunctionArgs["context"]) => {
  return (
    getServerEnvValue(context, "STRIPE_SECRET_KEY") ??
    (await getLocalEnvFileValue("STRIPE_SECRET_KEY"))
  )
}

const bodySchema = object({
  packageId: string(),
  customCoins: optional(number()),
  successPath: optional(string()),
  cancelPath: optional(string()),
  locale: optional(string()),
})

const toSafeRelativePath = (value: string | undefined) => {
  if (!value) {
    return null
  }

  if (!value.startsWith("/") || value.startsWith("//")) {
    return null
  }

  return value
}

export async function action({ request, context }: ActionFunctionArgs) {
  if (request.method !== "POST") {
    return toJsonResponse({ error: "Method not allowed", data: null }, 405)
  }

  const authorization = request.headers.get("authorization")
  const wpUserId = request.headers.get("wp-user-id")
  if (!authorization?.startsWith("Bearer ")) {
    return toJsonResponse({ error: "Unauthorized", data: null }, 401)
  }

  const graphqlEndpoint = getServerEnvValue(
    context,
    "VITE_GRAPHQL_ENDPOINT_REMIX",
  )
  if (!graphqlEndpoint) {
    return toJsonResponse(
      { error: "VITE_GRAPHQL_ENDPOINT_REMIX is not configured", data: null },
      500,
    )
  }

  const viewer = await verifyViewerFromGraphQL({
    graphqlEndpoint,
    authorization,
    wpUserId: wpUserId ?? undefined,
  })

  if (!viewer) {
    return toJsonResponse({ error: "Unauthorized", data: null }, 401)
  }
  // プランを読めていないまま進めると、有料の人が無料のプランとして扱われる（付与・上乗せが変わる）
  if (viewer.currentPassUnknown === true) return passUnknownResponse()

  const parsedBody = safeParse(bodySchema, await request.json())
  if (!parsedBody.success) {
    return toJsonResponse({ error: "Invalid request body", data: null }, 400)
  }

  const packageId = parsePremiumCoinPackageId(parsedBody.output.packageId)
  if (!packageId) {
    return toJsonResponse({ error: "Invalid packageId", data: null }, 400)
  }

  const successPath = toSafeRelativePath(parsedBody.output.successPath)
  const cancelPath = toSafeRelativePath(parsedBody.output.cancelPath)

  let coins: number
  let bonusCoins: number
  let priceYen: number

  if (packageId === "PREMIUM_COINS_CUSTOM") {
    const customCoins = parsedBody.output.customCoins
    if (
      typeof customCoins !== "number" ||
      !Number.isInteger(customCoins) ||
      customCoins < MIN_CUSTOM_COINS
    ) {
      return toJsonResponse(
        {
          error: `customCoins must be an integer >= ${MIN_CUSTOM_COINS}`,
          data: null,
        },
        400,
      )
    }
    coins = customCoins
    bonusCoins = calcBonusCoins(customCoins)
    priceYen = calcCustomPriceYen(customCoins)
  } else {
    const pkg = PREMIUM_COIN_PACKAGES[packageId]
    coins = pkg.coins
    bonusCoins = pkg.bonusCoins
    priceYen = pkg.priceYen
  }

  // 期間限定の増量（4 周年前夜祭など。期間はサーバーの時刻で決める）
  bonusCoins += calcCampaignBonusCoins(coins)

  // はじめての購入・プラン加入中の上乗せ（判定に失敗したら上乗せなしで続ける）
  let passType: string | null = viewer.currentPassType ?? null
  try {
    const offer = await callAipictorsApi<PremiumCoinOffer>(
      context,
      `/stripe/checkout/premium-coins/offer/${encodeURIComponent(viewer.userId)}`,
    )
    if (offer.data) {
      passType = offer.data.passType ?? passType
      const extra = calcOfferBonusCoins(coins, {
        isFirstPurchase: offer.data.isFirstPurchase,
        passType,
      })
      bonusCoins += extra.firstPurchase + extra.member
    }
  } catch (error) {
    console.error("premium coin offer check failed", error)
  }

  // 期間限定の値引き（プラン加入中は上乗せ。期間はサーバーの時刻で決める）
  priceYen = calcSalePriceYen(priceYen, passType)

  const apiBaseUrl =
    getServerEnvValue(context, "AIPICTORS_API_BASE_URL") ??
    "https://backend.aipictors.com"
  const internalToken =
    getServerEnvValue(context, "AIPICTORS_API_INTERNAL_TOKEN") ??
    getServerEnvValue(context, "INTERNAL_API_TOKEN")
  const cfAccessClientId = getServerEnvValue(
    context,
    "AIPICTORS_API_CF_ACCESS_CLIENT_ID",
  )
  const cfAccessClientSecret = getServerEnvValue(
    context,
    "AIPICTORS_API_CF_ACCESS_CLIENT_SECRET",
  )

  if (!internalToken) {
    return toJsonResponse(
      { error: "AIPICTORS_API_INTERNAL_TOKEN is not configured", data: null },
      500,
    )
  }

  const requestUrl = new URL(request.url)
  const appOrigin = `${requestUrl.protocol}//${requestUrl.host}`
  const stripeSecretKey = await getStripeSecretKey(context)

  if (stripeSecretKey && appOrigin.includes("localhost")) {
    const directCheckoutJson = (await createPremiumCoinCheckoutDirect({
      secretKey: stripeSecretKey,
      origin: appOrigin,
      userId: viewer.userId,
      coins,
      bonusCoins,
      priceYen,
      successPath: successPath ?? undefined,
      cancelPath: cancelPath ?? undefined,
    })) as {
      url?: string
      error?: { message?: string }
    }

    if (directCheckoutJson.url) {
      return toJsonResponse(
        {
          error: null,
          data: {
            checkoutUrl: directCheckoutJson.url,
            coins,
            bonusCoins,
            totalCoins: coins + bonusCoins,
            priceYen,
          },
        },
        200,
      )
    }

    return toJsonResponse(
      {
        error:
          directCheckoutJson.error?.message ??
          "Failed to create Stripe checkout session",
        data: null,
      },
      502,
    )
  }

  const apiResponse = await fetchWithTimeout(
    `${apiBaseUrl}/stripe/checkout/premium-coins`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${internalToken}`,
        "Content-Type": "application/json",
        ...(cfAccessClientId && cfAccessClientSecret
          ? {
              "CF-Access-Client-Id": cfAccessClientId,
              "CF-Access-Client-Secret": cfAccessClientSecret,
            }
          : {}),
      },
      body: JSON.stringify({
        userId: viewer.userId,
        coins,
        bonusCoins,
        priceYen,
        origin: appOrigin,
        successPath: successPath ?? undefined,
        cancelPath: cancelPath ?? undefined,
        // 英語のページから来た人には、Stripe の決済画面も英語で出す
        locale: getCheckoutLocale(request, parsedBody.output.locale),
      }),
    },
  )

  const apiJson = (await apiResponse.json()) as {
    error: string | null
    data?: { url?: string }
  }

  let checkoutUrl = apiJson.data?.url

  if (
    (!apiResponse.ok || apiJson.error || !checkoutUrl) &&
    apiResponse.status === 404 &&
    apiJson.error === "Not found"
  ) {
    const stripeSecretKey = await getStripeSecretKey(context)

    if (stripeSecretKey) {
      const directCheckoutJson = (await createPremiumCoinCheckoutDirect({
        secretKey: stripeSecretKey,
        origin: appOrigin,
        userId: viewer.userId,
        coins,
        bonusCoins,
        priceYen,
        successPath: successPath ?? undefined,
        cancelPath: cancelPath ?? undefined,
      })) as {
        url?: string
        error?: { message?: string }
      }

      if (directCheckoutJson.url) {
        checkoutUrl = directCheckoutJson.url
      } else {
        return toJsonResponse(
          {
            error:
              directCheckoutJson.error?.message ??
              "Failed to create Stripe checkout session",
            data: null,
          },
          502,
        )
      }
    }
  }

  if (!apiResponse.ok || apiJson.error || !checkoutUrl) {
    return toJsonResponse(
      {
        error: apiJson.error ?? "Failed to create Stripe checkout session",
        data: null,
      },
      502,
    )
  }

  return toJsonResponse(
    {
      error: null,
      data: {
        checkoutUrl,
        coins,
        bonusCoins,
        totalCoins: coins + bonusCoins,
        priceYen,
      },
    },
    200,
  )
}
