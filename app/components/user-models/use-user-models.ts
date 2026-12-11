import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { useContext } from "react"
import { AuthContext } from "~/contexts/auth-context"
import {
  fetchFavoriteUserModels,
  fetchMyUserModels,
  fetchUserModel,
  fetchUserModels,
  setUserModelFavorite,
} from "~/lib/user-models/client"
import type { UserModel, UserModelListParams } from "~/lib/user-models/types"

const PAGE_SIZE = 24

export const userModelsQueryKeys = {
  all: ["user-models"] as const,
  list: (params: UserModelListParams) =>
    ["user-models", "list", params] as const,
  detail: (id: string) => ["user-models", "detail", id] as const,
  mine: () => ["user-models", "mine"] as const,
  favorites: () => ["user-models", "favorites"] as const,
}

/**
 * みんなのモデル一覧（無限スクロール）
 */
export function useUserModelsInfinite(
  params: Omit<UserModelListParams, "offset" | "limit">,
  options: { enabled?: boolean; pageSize?: number } = {},
) {
  const authContext = useContext(AuthContext)
  const pageSize = options.pageSize ?? PAGE_SIZE

  return useInfiniteQuery({
    queryKey: [...userModelsQueryKeys.list(params), pageSize],
    enabled: (options.enabled ?? true) && !authContext.isLoading,
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      fetchUserModels({ ...params, offset: pageParam, limit: pageSize }),
    getNextPageParam: (lastPage, pages) => {
      if (!lastPage.hasMore) return undefined
      return pages.reduce((sum, page) => sum + page.models.length, 0)
    },
    staleTime: 60_000,
  })
}

/**
 * みんなのモデルの件数（モデルライブラリのメニューに出す）
 */
export function useUserModelsCount(
  params: Pick<UserModelListParams, "ratings">,
) {
  const authContext = useContext(AuthContext)
  return useQuery({
    queryKey: [...userModelsQueryKeys.list(params), "count"],
    enabled: !authContext.isLoading,
    queryFn: async () => {
      const result = await fetchUserModels({ ...params, offset: 0, limit: 1 })
      return result.totalCount
    },
    staleTime: 60_000,
  })
}

export function useUserModel(id: string | null | undefined) {
  const authContext = useContext(AuthContext)
  return useQuery({
    queryKey: userModelsQueryKeys.detail(id ?? ""),
    enabled: Boolean(id) && !authContext.isLoading,
    queryFn: () => fetchUserModel(id ?? ""),
    staleTime: 60_000,
    retry: (count, error) => {
      const status =
        typeof error === "object" && error !== null && "status" in error
          ? Number((error as { status: unknown }).status)
          : 0
      return status >= 500 && count < 2
    },
  })
}

export function useMyUserModels() {
  const authContext = useContext(AuthContext)
  return useQuery({
    queryKey: userModelsQueryKeys.mine(),
    enabled: authContext.isLoggedIn,
    queryFn: fetchMyUserModels,
    staleTime: 10_000,
  })
}

type FavoriteUserModels = { ids: string[]; models: UserModel[] }

/**
 * お気に入りのみんなのモデル（モデルライブラリの星。ログイン中だけ読む）
 */
export function useFavoriteUserModels(options: { enabled?: boolean } = {}) {
  const authContext = useContext(AuthContext)
  return useQuery({
    queryKey: userModelsQueryKeys.favorites(),
    enabled: authContext.isLoggedIn && (options.enabled ?? true),
    queryFn: fetchFavoriteUserModels,
    staleTime: 30_000,
  })
}

/**
 * 一覧のカードの星の更新後の一覧（押した瞬間に星を変えるため。通信が失敗したら戻す）
 */
export const applyFavoriteToggle = (
  current: FavoriteUserModels | undefined,
  model: UserModel,
  isFavorite: boolean,
): FavoriteUserModels => {
  const rest = (current?.models ?? []).filter((item) => item.id !== model.id)
  const models = isFavorite ? [model, ...rest] : rest
  return { ids: models.map((item) => item.id), models }
}

export function useToggleUserModelFavorite(props: {
  onError?(error: unknown): void
}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (variables: { model: UserModel; isFavorite: boolean }) =>
      setUserModelFavorite(variables.model.id, variables.isFavorite),
    onMutate: async (variables) => {
      const key = userModelsQueryKeys.favorites()
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<FavoriteUserModels>(key)
      queryClient.setQueryData<FavoriteUserModels>(
        key,
        applyFavoriteToggle(previous, variables.model, variables.isFavorite),
      )
      return { previous }
    },
    onError: (error, _variables, context) => {
      queryClient.setQueryData(
        userModelsQueryKeys.favorites(),
        context?.previous,
      )
      props.onError?.(error)
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: userModelsQueryKeys.favorites(),
      })
    },
  })
}
