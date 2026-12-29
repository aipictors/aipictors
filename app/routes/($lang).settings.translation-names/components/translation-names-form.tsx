import { useMutation, useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { graphql } from "gql.tada"
import { LanguagesIcon, Loader2Icon, PencilIcon, Trash2Icon } from "lucide-react"
import { useContext, useRef, useState } from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { AuthContext } from "~/contexts/auth-context"
import {
  SettingsEmptyState,
  SettingsField,
  SettingsSection,
} from "~/routes/($lang).settings/components/settings-section"
import { toDisplayErrorMessage } from "~/utils/localized-error-message"

/** aipictors-system の lib/translation-terms.ts と同じ上限 */
const MAX_COUNT = 100
const MAX_SOURCE_LENGTH = 40
const MAX_ENGLISH_LENGTH = 60

/**
 * 翻訳で使う名前の登録・変更・削除。登録すると、その名前を含む自分の作品が訳し直される
 */
export function TranslationNamesForm() {
  const { t } = useLingui()
  const authContext = useContext(AuthContext)
  const [source, setSource] = useState("")
  const [english, setEnglish] = useState("")
  /** つづりを直している名前（新しく足すときは null） */
  const [editing, setEditing] = useState<string | null>(null)
  const englishRef = useRef<HTMLInputElement>(null)

  const { data, loading, refetch } = useQuery(viewerTranslationTermsQuery, {
    skip: authContext.isLoading || authContext.isNotLoggedIn,
    fetchPolicy: "cache-and-network",
  })
  const [save, { loading: isSaving }] = useMutation(saveTranslationTermMutation)
  const [remove, { loading: isRemoving }] = useMutation(
    deleteTranslationTermMutation,
  )

  const terms = data?.viewer?.translationTerms ?? []

  const reset = () => {
    setSource("")
    setEnglish("")
    setEditing(null)
  }

  const onSave = async () => {
    const name = source.trim()
    if (name === "" || isSaving) return
    try {
      const result = await save({
        variables: { input: { source: name, english: english.trim() } },
      })
      const count = result.data?.saveTranslationTerm.retranslatingCount ?? 0
      toast.success(
        count > 0
          ? t`「${name}」を登録しました。この名前を含む作品 ${count} 件を、しばらくすると新しい翻訳に差し替えます`
          : t`「${name}」を登録しました`,
      )
      reset()
      await refetch()
    } catch (error) {
      toast.error(toDisplayErrorMessage(error, t`登録できませんでした`))
    }
  }

  const onRemove = async (name: string) => {
    try {
      await remove({ variables: { source: name } })
      if (editing === name) reset()
      toast(t`「${name}」の登録を消しました`)
      await refetch()
    } catch (error) {
      toast.error(toDisplayErrorMessage(error, t`消せませんでした`))
    }
  }

  return (
    <div className="space-y-4">
      <SettingsSection
        description={t`キャラ名などを登録すると、作品のタイトルと説明を自動で翻訳するときに、意味で訳さず名前として扱います`}
      >
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            void onSave()
          }}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <SettingsField
              htmlFor="translation-name-source"
              label={t`名前`}
              hint={t`「さん」などの呼び方まで含めて名前なら、そのまま登録してください`}
            >
              <Input
                id="translation-name-source"
                value={source}
                onChange={(event) => setSource(event.target.value)}
                placeholder="ぴくたーちゃん"
                maxLength={MAX_SOURCE_LENGTH}
                disabled={editing !== null}
                autoComplete="off"
              />
            </SettingsField>
            <SettingsField
              htmlFor="translation-name-english"
              label={t`英語のつづり（任意）`}
              hint={t`空欄なら、読みをローマ字にします`}
            >
              <Input
                id="translation-name-english"
                ref={englishRef}
                value={english}
                onChange={(event) => setEnglish(event.target.value)}
                placeholder="Pictor-chan"
                maxLength={MAX_ENGLISH_LENGTH}
                autoComplete="off"
              />
            </SettingsField>
          </div>
          <div className="flex justify-end gap-2">
            {editing !== null && (
              <Button type="button" variant="ghost" onClick={reset}>
                {t`キャンセル`}
              </Button>
            )}
            <Button
              type="submit"
              disabled={
                isSaving ||
                source.trim() === "" ||
                (editing === null && terms.length >= MAX_COUNT)
              }
            >
              {isSaving && <Loader2Icon className="mr-1 size-4 animate-spin" />}
              {editing === null ? t`追加` : t`変更を保存`}
            </Button>
          </div>
        </form>
      </SettingsSection>

      {terms.length > 0 && (
        <SettingsSection
          title={t`登録した名前`}
          action={
            <span className="text-muted-foreground text-xs tabular-nums">
              {terms.length} / {MAX_COUNT}
            </span>
          }
        >
          <ul className="-my-2 divide-y">
            {terms.map((term) => (
              <li key={term.source} className="flex items-center gap-1 py-2">
                <div className="min-w-0 flex-1">
                  <p className="break-words font-medium text-sm">
                    {term.source}
                  </p>
                  <p className="break-words text-muted-foreground text-xs">
                    {term.english || t`読みをローマ字に`}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t`「${term.source}」を編集`}
                  onClick={() => {
                    setEditing(term.source)
                    setSource(term.source)
                    setEnglish(term.english)
                    englishRef.current?.focus()
                  }}
                >
                  <PencilIcon className="size-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t`「${term.source}」の登録を消す`}
                  disabled={isRemoving}
                  onClick={() => void onRemove(term.source)}
                >
                  <Trash2Icon className="size-4" />
                </Button>
              </li>
            ))}
          </ul>
        </SettingsSection>
      )}

      {data?.viewer && terms.length === 0 && !loading && (
        <SettingsEmptyState
          icon={<LanguagesIcon />}
          title={t`まだ名前を登録していません`}
        />
      )}

      <p className="px-1 text-muted-foreground text-xs leading-5">
        {t`自分で入力した英語のタイトル・説明は変わりません。登録を消しても、今ある翻訳はそのまま残ります。`}
      </p>
    </div>
  )
}

const viewerTranslationTermsQuery = graphql(
  `query ViewerTranslationTerms {
    viewer {
      id
      translationTerms {
        source
        english
      }
    }
  }`,
)

const saveTranslationTermMutation = graphql(
  `mutation SaveTranslationTerm($input: SaveTranslationTermInput!) {
    saveTranslationTerm(input: $input) {
      term {
        source
        english
      }
      retranslatingCount
    }
  }`,
)

const deleteTranslationTermMutation = graphql(
  `mutation DeleteTranslationTerm($source: String!) {
    deleteTranslationTerm(source: $source)
  }`,
)
