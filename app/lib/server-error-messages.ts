import type { I18n, MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { containsJapanese } from "~/utils/contains-japanese"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"

/**
 * サーバー（GraphQL）が日本語で返すエラー文の訳。
 * 先頭の値は文末の「。」を除いた日本語の文で、エラー文にその文が含まれていれば訳に置き換える（長い文が先）。
 * 日付・名前などの変わる部分を含む文は、変わらない部分だけで照合し、訳は変わる部分を含めない。
 */
const knownMessages: readonly [key: string, descriptor: MessageDescriptor][] = [
  ["Gemini Nano Banana / Gemini Nano Banana 2 はLite以上のプランの機能です（Nano Banana 2 はStandard以上）。無料プランでは現在ご利用いただけません。フリーコインで作れるのは週にLite 5枚・Standard 20枚・Premium 40枚までで、超えた分はプレミアムコインで作れます", msg({ message: "Gemini Nano Banana / Gemini Nano Banana 2 はLite以上のプランの機能です（Nano Banana 2 はStandard以上）。無料プランでは現在ご利用いただけません。フリーコインで作れるのは週にLite 5枚・Standard 20枚・Premium 40枚までで、超えた分はプレミアムコインで作れます。", context: "server-error" })],
  ["Google Play の購入情報を確認できませんでした（サーバーの設定またはGoogle側の問題です）。しばらくしてからアプリを開き直すか、［購入を復元］してください。反映できないままの購入は Google Play から自動で返金されます", msg({ message: "Google Play の購入情報を確認できませんでした（サーバーの設定またはGoogle側の問題です）。しばらくしてからアプリを開き直すか、［購入を復元］してください。反映できないままの購入は Google Play から自動で返金されます。", context: "server-error" })],
  ["Android アプリ（Google Play）で加入中のプランがあるため、App Store のプランを反映できませんでした。Google Play ストアの［定期購入］でプランを解約してから、アプリで［購入を復元］してください", msg({ message: "Android アプリ（Google Play）で加入中のプランがあるため、App Store のプランを反映できませんでした。Google Play ストアの［定期購入］でプランを解約してから、アプリで［購入を復元］してください。", context: "server-error" })],
  ["ウェブ版（クレジットカード等）で加入中のプランがあるため、Google Play のプランを反映できませんでした。ウェブ版の［Aipictors+］ページでプランを解約してから、アプリで［購入を復元］してください", msg({ message: "ウェブ版（クレジットカード等）で加入中のプランがあるため、Google Play のプランを反映できませんでした。ウェブ版の［Aipictors+］ページでプランを解約してから、アプリで［購入を復元］してください。", context: "server-error" })],
  ["ウェブ版（クレジットカード等）で加入中のプランがあるため、App Store のプランを反映できませんでした。ウェブ版の［Aipictors+］ページでプランを解約してから、アプリで［購入を復元］してください", msg({ message: "ウェブ版（クレジットカード等）で加入中のプランがあるため、App Store のプランを反映できませんでした。ウェブ版の［Aipictors+］ページでプランを解約してから、アプリで［購入を復元］してください。", context: "server-error" })],
  ["今週の Gemini の枠を使い切りました。設定でプレミアムコインを生成に使わないようにしているため、毎週月曜 0 時に枠が戻るまで Gemini では作れません（ほかのモデルは今まで通り使えます）", msg({ message: "今週の Gemini の枠を使い切りました。設定でプレミアムコインを生成に使わないようにしているため、毎週月曜 0 時に枠が戻るまで Gemini では作れません（ほかのモデルは今まで通り使えます）。", context: "server-error" })],
  ["サークルの ID が見つかりませんでした。FANZA 同人のサークルの作品一覧（URL に article=maker/id= が入ったページ）の URL を入力してください", msg({ message: "サークルの ID が見つかりませんでした。FANZA 同人のサークルの作品一覧（URL に article=maker/id= が入ったページ）の URL を入力してください。", context: "server-error" })],
  ["赤十字マークの利用は法律で禁止されているため、投稿できません。色を変更するか、モザイクをかけるなどしてから再投稿をお願いします。詳細は規約をご覧ください", msg({ message: "赤十字マークの利用は法律で禁止されているため、投稿できません。色を変更するか、モザイクをかけるなどしてから再投稿をお願いします。詳細は規約をご覧ください。", context: "server-error" })],
  ["画像修正はFreeプランでは1日3回まで、Liteプランでは1日5回までです。Standard / Premiumプランは回数制限なしで利用できます", msg({ message: "画像修正はFreeプランでは1日3回まで、Liteプランでは1日5回までです。Standard / Premiumプランは回数制限なしで利用できます。", context: "server-error" })],
  ["複数の方から通報があったため、運営が確認するまで一時非公開にしています。ガイドラインに沿うよう直せる場合は、直してから公開の申請をしてください", msg({ message: "複数の方から通報があったため、運営が確認するまで一時非公開にしています。ガイドラインに沿うよう直せる場合は、直してから公開の申請をしてください。", context: "server-error" })],
  ["画像修正は Free / Lite プランでは1日3回までです。Standard / Premium プランは回数制限なしで利用できます", msg({ message: "画像修正は Free / Lite プランでは1日3回までです。Standard / Premium プランは回数制限なしで利用できます。", context: "server-error" })],
  ["アニメーションのアイコン・ヘッダーは Aipictors+（有料プラン）の特典です。静止画を選ぶか、プランに加入してからお試しください", msg({ message: "アニメーションのアイコン・ヘッダーは Aipictors+（有料プラン）の特典です。静止画を選ぶか、プランに加入してからお試しください。", context: "server-error" })],
  ["この Google Play の購入は別の Aipictors アカウントに紐付いているため、このアカウントには反映できません", msg({ message: "この Google Play の購入は別の Aipictors アカウントに紐付いているため、このアカウントには反映できません", context: "server-error" })],
  ["この App Store の購入は別の Aipictors アカウントに紐付いているため、このアカウントには反映できません", msg({ message: "この App Store の購入は別の Aipictors アカウントに紐付いているため、このアカウントには反映できません", context: "server-error" })],
  ["認証メールを送ったばかりです。届いたメールをご確認ください。届かないときは、30 秒ほどおいてからもう一度お試しください", msg({ message: "認証メールを送ったばかりです。届いたメールをご確認ください。届かないときは、30 秒ほどおいてからもう一度お試しください", context: "server-error" })],
  ["お試し生成が終了しました、画面更新して再度実行し本人確認（Google または LINE）を完了してください", msg({ message: "お試し生成が終了しました、画面更新して再度実行し本人確認（Google または LINE）を完了してください。", context: "server-error" })],
  ["FANZA のサークルは、FANZA（dmm.co.jp）のサークルのページの URL で入力してください", msg({ message: "FANZA のサークルは、FANZA（dmm.co.jp）のサークルのページの URL で入力してください。", context: "server-error" })],
  ["児童ポルノと誤認される恐れがあったため、非公開とさせていただきました。判断例については規約をご参照ください", msg({ message: "児童ポルノと誤認される恐れがあったため、非公開とさせていただきました。判断例については規約をご参照ください。", context: "server-error" })],
  ["規約違反（複数アカウントでの生成、無修正画像の生成、児童ポルノの生成）が検出されたため生成停止しております", msg({ message: "規約違反（複数アカウントでの生成、無修正画像の生成、児童ポルノの生成）が検出されたため生成停止しております。", context: "server-error" })],
  ["内容についてのご質問やご意見は、お問い合わせ（hello@aipictors.com）からお送りください", msg({ message: "内容についてのご質問やご意見は、お問い合わせ（hello@aipictors.com）からお送りください。", context: "server-error" })],
  ["必要個所のモザイクが規定より薄いか、無加工のため、モザイクの追加を実施しました。詳細は規約をご覧ください", msg({ message: "必要個所のモザイクが規定より薄いか、無加工のため、モザイクの追加を実施しました。詳細は規約をご覧ください。", context: "server-error" })],
  ["有料プランが自動で更新されます。一時停止の前に解約の予約をしてください（期間の終わりまでは使えます）", msg({ message: "有料プランが自動で更新されます。一時停止の前に解約の予約をしてください（期間の終わりまでは使えます）。", context: "server-error" })],
  ["自動判定のため、間違っていることがあります。判定が違う場合は「判定が違う」から運営にお知らせください", msg({ message: "自動判定のため、間違っていることがあります。判定が違う場合は「判定が違う」から運営にお知らせください。", context: "server-error" })],
  ["適用中のユーザーイベントタグ同士で対象年齢種別の共通設定がありません。イベントタグを見直してください", msg({ message: "適用中のユーザーイベントタグ同士で対象年齢種別の共通設定がありません。イベントタグを見直してください。", context: "server-error" })],
  ["サイトで禁止されているコンテンツへの誘導は禁止とさせていただいています。詳細は規約をご確認ください", msg({ message: "サイトで禁止されているコンテンツへの誘導は禁止とさせていただいています。詳細は規約をご確認ください。", context: "server-error" })],
  ["商業用の広告や宣伝、勧誘を目的とする投稿は禁止とさせていただいています。詳細は規約をご確認ください", msg({ message: "商業用の広告や宣伝、勧誘を目的とする投稿は禁止とさせていただいています。詳細は規約をご確認ください。", context: "server-error" })],
  ["申し訳ございませんが、現在自動応答システムに問題が発生しております。後ほど担当者から回答いたします", msg({ message: "申し訳ございませんが、現在自動応答システムに問題が発生しております。後ほど担当者から回答いたします。", context: "server-error" })],
  ["FANZA のサークルは、サークルのページの URL か ID（数字）で入力してください", msg({ message: "FANZA のサークルは、サークルのページの URL か ID（数字）で入力してください。", context: "server-error" })],
  ["Google Play に問い合わせできませんでした。時間をおいてもう一度お試しください", msg({ message: "Google Play に問い合わせできませんでした。時間をおいてもう一度お試しください", context: "server-error" })],
  ["有料プランの解約に失敗したため、退会できませんでした。時間をおいてもう一度お試しください", msg({ message: "有料プランの解約に失敗したため、退会できませんでした。時間をおいてもう一度お試しください。", context: "server-error" })],
  ["申し訳ございません。予約投稿時間に作品が2つ集中しています。時間をずらしてご更新ください", msg({ message: "申し訳ございません。予約投稿時間に作品が2つ集中しています。時間をずらしてご更新ください。", context: "server-error" })],
  ["FANZA の販売ページは https:// から始まる URL で入力してください", msg({ message: "FANZA の販売ページは https:// から始まる URL で入力してください。", context: "server-error" })],
  ["フリーコインが足りません（設定でプレミアムコインを生成に使わないようにしています）", msg({ message: "フリーコインが足りません（設定でプレミアムコインを生成に使わないようにしています）。", context: "server-error" })],
  ["申し訳ございません、1日あたり30枚まで投稿できます。翌日以降の予約投稿は可能です", msg({ message: "申し訳ございません、1日あたり30枚まで投稿できます。翌日以降の予約投稿は可能です。", context: "server-error" })],
  ["申し訳ございません、モデル情報が取得できませんでした、別のモデルを選択してください", msg({ message: "申し訳ございません、モデル情報が取得できませんでした、別のモデルを選択してください", context: "server-error" })],
  ["前回の結果を確認しています。しばらくしても反映されないときはお問い合わせください", msg({ message: "前回の結果を確認しています。しばらくしても反映されないときはお問い合わせください", context: "server-error" })],
  ["この枠の購入を確認しています。しばらくしても使えないときはお問い合わせください", msg({ message: "この枠の購入を確認しています。しばらくしても使えないときはお問い合わせください", context: "server-error" })],
  ["FANZA の販売ページ（dmm.co.jp）の URL を入力してください", msg({ message: "FANZA の販売ページ（dmm.co.jp）の URL を入力してください。", context: "server-error" })],
  ["お題や備考で他のユーザーを名指しすることはできません。内容を見直してください", msg({ message: "お題や備考で他のユーザーを名指しすることはできません。内容を見直してください", context: "server-error" })],
  ["このイベントは運営により非表示になっています。お問い合わせからご連絡ください", msg({ message: "このイベントは運営により非表示になっています。お問い合わせからご連絡ください", context: "server-error" })],
  ["予約公開日時がイベント開催期間外です。\\n開催期間内の日付を指定してください", msg({ message: "予約公開日時がイベント開催期間外です。\\n開催期間内の日付を指定してください。", context: "server-error" })],
  ["宣伝枠の購入を確認しています。しばらくしても出ないときはお問い合わせください", msg({ message: "宣伝枠の購入を確認しています。しばらくしても出ないときはお問い合わせください", context: "server-error" })],
  ["特定の人やユーザーへの誹謗中傷・からかい・決めつけを含む内容は提案できません", msg({ message: "特定の人やユーザーへの誹謗中傷・からかい・決めつけを含む内容は提案できません", context: "server-error" })],
  ["このイベントはまだ開始されていません。\\nイベント開始後に投稿してください", msg({ message: "このイベントはまだ開始されていません。\\nイベント開始後に投稿してください。", context: "server-error" })],
  ["アカウントを一時停止した日時（UNIX 秒）。停止していなければ null", msg({ message: "アカウントを一時停止した日時（UNIX 秒）。停止していなければ null", context: "server-error" })],
  ["この年齢区分の宣伝枠はコインで購入済みです。終わってから宣伝してください", msg({ message: "この年齢区分の宣伝枠はコインで購入済みです。終わってから宣伝してください。", context: "server-error" })],
  ["認証メールを送った回数が多すぎます。1 時間ほどおいてからお試しください", msg({ message: "認証メールを送った回数が多すぎます。1 時間ほどおいてからお試しください", context: "server-error" })],
  ["FANZA の販売ページの保存に失敗しました。作品は保存されています", msg({ message: "FANZA の販売ページの保存に失敗しました。作品は保存されています。", context: "server-error" })],
  ["ステップ数が上限を超えています、1以上30以下の値を入力してください", msg({ message: "ステップ数が上限を超えています、1以上30以下の値を入力してください。", context: "server-error" })],
  ["契約に同意する必要があります、画面更新して再度生成を行ってください", msg({ message: "契約に同意する必要があります、画面更新して再度生成を行ってください。", context: "server-error" })],
  ["コインを反映できませんでした。時間をおいてもう一度お試しください", msg({ message: "コインを反映できませんでした。時間をおいてもう一度お試しください", context: "server-error" })],
  ["非サブスクユーザーまたはプラン取得エラー、IP制限チェックを継続", msg({ message: "非サブスクユーザーまたはプラン取得エラー、IP制限チェックを継続", context: "server-error" })],
  ["アクセスが集中しています。少し待ってからもう一度お試しください", msg({ message: "アクセスが集中しています。少し待ってからもう一度お試しください。", context: "server-error" })],
  ["公式・運営と紛らわしい名前は使えません。別の名前にしてください", msg({ message: "公式・運営と紛らわしい名前は使えません。別の名前にしてください", context: "server-error" })],
  ["利用規約に反する投稿があったため、お題の提案・作成はできません", msg({ message: "利用規約に反する投稿があったため、お題の提案・作成はできません。", context: "server-error" })],
  ["画像生成のモデルのレーティングは0~1の整数で指定してください", msg({ message: "画像生成のモデルのレーティングは0~1の整数で指定してください", context: "server-error" })],
  ["キャラクター自動作成付き表情差分生成中にエラーが発生しました", msg({ message: "キャラクター自動作成付き表情差分生成中にエラーが発生しました", context: "server-error" })],
  ["値段が変わりました。画面を更新してからもう一度お試しください", msg({ message: "値段が変わりました。画面を更新してからもう一度お試しください", context: "server-error" })],
  ["アカウントは一時停止中です。再開すると使えるようになります", msg({ message: "アカウントは一時停止中です。再開すると使えるようになります。", context: "server-error" })],
  ["モデルの確認に失敗しました。時間をおいて再度お試しください", msg({ message: "モデルの確認に失敗しました。時間をおいて再度お試しください。", context: "server-error" })],
  ["Google Play の購入情報を確認できませんでした", msg({ message: "Google Play の購入情報を確認できませんでした", context: "server-error" })],
  ["お題の提案とユーザー主催のお題の作成の停止を解除しました", msg({ message: "お題の提案とユーザー主催のお題の作成の停止を解除しました。", context: "server-error" })],
  ["公式イベントと重複するリンク名またはタグは使用できません", msg({ message: "公式イベントと重複するリンク名またはタグは使用できません", context: "server-error" })],
  ["審査中または承認済みのコメントには異議申し立てできません", msg({ message: "審査中または承認済みのコメントには異議申し立てできません。", context: "server-error" })],
  ["FANZA の販売ページの URL を入力してください", msg({ message: "FANZA の販売ページの URL を入力してください。", context: "server-error" })],
  ["この日付はすでに採用済みのお題があるため提案できません", msg({ message: "この日付はすでに採用済みのお題があるため提案できません", context: "server-error" })],
  ["すでに運営にお知らせしています。確認までお待ちください", msg({ message: "すでに運営にお知らせしています。確認までお待ちください", context: "server-error" })],
  ["ほかの画面で引いています。少し待ってからお試しください", msg({ message: "ほかの画面で引いています。少し待ってからお試しください", context: "server-error" })],
  ["他人のプライベートフォルダ数は取得することができません", msg({ message: "他人のプライベートフォルダ数は取得することができません", context: "server-error" })],
  ["私のページも見に行ってくださいね、よろしくお願いします", msg({ message: "私のページも見に行ってくださいね、よろしくお願いします", context: "server-error" })],
  ["通報に失敗しました。時間をおいてもう一度お試しください", msg({ message: "通報に失敗しました。時間をおいてもう一度お試しください。", context: "server-error" })],
  ["App Store の購入情報を確認できませんでした", msg({ message: "App Store の購入情報を確認できませんでした", context: "server-error" })],
  ["サブスクリプションユーザの場合、i2iを利用可能です", msg({ message: "サブスクリプションユーザの場合、i2iを利用可能です。", context: "server-error" })],
  ["他人のプライベートフォルダは取得することができません", msg({ message: "他人のプライベートフォルダは取得することができません", context: "server-error" })],
  ["申し訳ございません、予約投稿は最大10件まで可能です", msg({ message: "申し訳ございません、予約投稿は最大10件まで可能です。", context: "server-error" })],
  ["AI判定の再依頼は前回依頼から24時間後に可能です", msg({ message: "AI判定の再依頼は前回依頼から24時間後に可能です", context: "server-error" })],
  ["ステータスの期限は31日先までの時刻にしてください", msg({ message: "ステータスの期限は31日先までの時刻にしてください", context: "server-error" })],
  ["タイトルは1文字以上80文字以下で入力してください", msg({ message: "タイトルは1文字以上80文字以下で入力してください", context: "server-error" })],
  ["このユーザーにはコメントやメッセージを送れません", msg({ message: "このユーザーにはコメントやメッセージを送れません。", context: "server-error" })],
  ["このユーザーは現在アカウントを一時停止しています", msg({ message: "このユーザーは現在アカウントを一時停止しています。", context: "server-error" })],
  ["キャラクター表情差分生成中にエラーが発生しました", msg({ message: "キャラクター表情差分生成中にエラーが発生しました", context: "server-error" })],
  ["デフォルトスタンプはマイスタンプに追加できません", msg({ message: "デフォルトスタンプはマイスタンプに追加できません。", context: "server-error" })],
  ["ピックアップ作品に存在しない作品が含まれています", msg({ message: "ピックアップ作品に存在しない作品が含まれています。", context: "server-error" })],
  ["プランに加入中のため、ライト1日体験は使えません", msg({ message: "プランに加入中のため、ライト1日体験は使えません", context: "server-error" })],
  ["先頭がビックリマークのタグは編集、削除できません", msg({ message: "先頭がビックリマークのタグは編集、削除できません", context: "server-error" })],
  ["採用・不採用が決まった提案の備考は編集できません", msg({ message: "採用・不採用が決まった提案の備考は編集できません", context: "server-error" })],
  ["お題は2文字以上80文字以下で入力してください", msg({ message: "お題は2文字以上80文字以下で入力してください", context: "server-error" })],
  ["削除されたキャラクターの表情は再生成できません", msg({ message: "削除されたキャラクターの表情は再生成できません", context: "server-error" })],
  ["最新メッセージがユーザからのものではありません", msg({ message: "最新メッセージがユーザからのものではありません", context: "server-error" })],
  ["申し訳ございません、スタイルの変更はできません", msg({ message: "申し訳ございません、スタイルの変更はできません。", context: "server-error" })],
  ["申し訳ございません、年齢制限の変更はできません", msg({ message: "申し訳ございません、年齢制限の変更はできません。", context: "server-error" })],
  ["画像生成の種類は0~5の整数で指定してください", msg({ message: "画像生成の種類は0~5の整数で指定してください", context: "server-error" })],
  ["素材画像が見つからないか、削除権限がありません", msg({ message: "素材画像が見つからないか、削除権限がありません。", context: "server-error" })],
  ["Google アカウントが連携されていません", msg({ message: "Google アカウントが連携されていません。", context: "server-error" })],
  ["このコメントに対して異議申し立てはできません", msg({ message: "このコメントに対して異議申し立てはできません。", context: "server-error" })],
  ["すでに同じ画像、同じURLの広告が存在します", msg({ message: "すでに同じ画像、同じURLの広告が存在します", context: "server-error" })],
  ["他のアクセス状態から下書きには変更できません", msg({ message: "他のアクセス状態から下書きには変更できません。", context: "server-error" })],
  ["他のイベントで使用中の主タグは設定できません", msg({ message: "他のイベントで使用中の主タグは設定できません", context: "server-error" })],
  ["保護済み履歴の設定可能数の上限に達しています", msg({ message: "保護済み履歴の設定可能数の上限に達しています。", context: "server-error" })],
  ["参加方法は1000文字以下で入力してください", msg({ message: "参加方法は1000文字以下で入力してください", context: "server-error" })],
  ["画像から表情差分生成中にエラーが発生しました", msg({ message: "画像から表情差分生成中にエラーが発生しました", context: "server-error" })],
  ["統合先には表示中の別のモデルを選んでください", msg({ message: "統合先には表示中の別のモデルを選んでください", context: "server-error" })],
  ["GEMINIのタスクはキャンセルできません", msg({ message: "GEMINIのタスクはキャンセルできません", context: "server-error" })],
  ["R18 のプロフィールの更新に失敗しました", msg({ message: "R18 のプロフィールの更新に失敗しました。", context: "server-error" })],
  ["フォローするユーザーが見つかりませんでした", msg({ message: "フォローするユーザーが見つかりませんでした。", context: "server-error" })],
  ["説明文は4000文字以下で入力してください", msg({ message: "説明文は4000文字以下で入力してください", context: "server-error" })],
  ["1日あたり3枚下書き、アーカイブできます", msg({ message: "1日あたり3枚下書き、アーカイブできます。", context: "server-error" })],
  ["AI判定対象の画像が見つかりませんでした", msg({ message: "AI判定対象の画像が見つかりませんでした", context: "server-error" })],
  ["この提案はすでに取り消しできない状態です", msg({ message: "この提案はすでに取り消しできない状態です", context: "server-error" })],
  ["この購入は別のアカウントに紐付いています", msg({ message: "この購入は別のアカウントに紐付いています", context: "server-error" })],
  ["すでに同じスラッグのシリーズが存在します", msg({ message: "すでに同じスラッグのシリーズが存在します。", context: "server-error" })],
  ["パスワードは8文字以上で入力してください", msg({ message: "パスワードは8文字以上で入力してください", context: "server-error" })],
  ["ブロック中のユーザーはフォローできません", msg({ message: "ブロック中のユーザーはフォローできません。", context: "server-error" })],
  ["プロモーション作品は1週間に1度までです", msg({ message: "プロモーション作品は1週間に1度までです。", context: "server-error" })],
  ["ユーザのプロフィールの作成に失敗しました", msg({ message: "ユーザのプロフィールの作成に失敗しました。", context: "server-error" })],
  ["ユーザのプロフィールの更新に失敗しました", msg({ message: "ユーザのプロフィールの更新に失敗しました。", context: "server-error" })],
  ["公開状態のスタンプが見つかりませんでした", msg({ message: "公開状態のスタンプが見つかりませんでした。", context: "server-error" })],
  ["FLUXのタスクはキャンセルできません", msg({ message: "FLUXのタスクはキャンセルできません", context: "server-error" })],
  ["このイベントを編集する権限がありません", msg({ message: "このイベントを編集する権限がありません", context: "server-error" })],
  ["このプロバイダーは紐付けられていません", msg({ message: "このプロバイダーは紐付けられていません", context: "server-error" })],
  ["この作品は自動判定で変更されていません", msg({ message: "この作品は自動判定で変更されていません", context: "server-error" })],
  ["スタンプの公開状態の変更に失敗しました", msg({ message: "スタンプの公開状態の変更に失敗しました", context: "server-error" })],
  ["フォルダのウォッチの解除に失敗しました", msg({ message: "フォルダのウォッチの解除に失敗しました。", context: "server-error" })],
  ["メールアドレスの形式が正しくありません", msg({ message: "メールアドレスの形式が正しくありません", context: "server-error" })],
  ["ライト1日体験は現在受け付けていません", msg({ message: "ライト1日体験は現在受け付けていません", context: "server-error" })],
  ["リンク名は3文字以上で入力してください", msg({ message: "リンク名は3文字以上で入力してください", context: "server-error" })],
  ["作品のブックマークの作成に失敗しました", msg({ message: "作品のブックマークの作成に失敗しました。", context: "server-error" })],
  ["備考は500文字以下で入力してください", msg({ message: "備考は500文字以下で入力してください", context: "server-error" })],
  ["削除先のフォルダが見つかりませんでした", msg({ message: "削除先のフォルダが見つかりませんでした。", context: "server-error" })],
  ["対象コメントの審査情報が見つかりません", msg({ message: "対象コメントの審査情報が見つかりません。", context: "server-error" })],
  ["対象年齢種別を1つ以上選択してください", msg({ message: "対象年齢種別を1つ以上選択してください", context: "server-error" })],
  ["指定されたキャラクターが見つかりません", msg({ message: "指定されたキャラクターが見つかりません", context: "server-error" })],
  ["返信先のコメントが見つかりませんでした", msg({ message: "返信先のコメントが見つかりませんでした。", context: "server-error" })],
  ["追加先のフォルダが見つかりませんでした", msg({ message: "追加先のフォルダが見つかりませんでした。", context: "server-error" })],
  ["開催期間は1か月以内に設定してください", msg({ message: "開催期間は1か月以内に設定してください", context: "server-error" })],
  ["Bot採点のリクエストに失敗しました", msg({ message: "Bot採点のリクエストに失敗しました", context: "server-error" })],
  ["お気に入り登録数が上限に達しています", msg({ message: "お気に入り登録数が上限に達しています", context: "server-error" })],
  ["このアカウントはすでに一時停止中です", msg({ message: "このアカウントはすでに一時停止中です。", context: "server-error" })],
  ["この作品はAI評価を利用していません", msg({ message: "この作品はAI評価を利用していません", context: "server-error" })],
  ["スタンプがマイスタンプ内に存在します", msg({ message: "スタンプがマイスタンプ内に存在します。", context: "server-error" })],
  ["タグは40文字以下で入力してください", msg({ message: "タグは40文字以下で入力してください", context: "server-error" })],
  ["モデル名に URL は入れられません", msg({ message: "モデル名に URL は入れられません", context: "server-error" })],
  ["ユーザのフォローの解除に失敗しました", msg({ message: "ユーザのフォローの解除に失敗しました。", context: "server-error" })],
  ["ユーザのブロックの解除に失敗しました", msg({ message: "ユーザのブロックの解除に失敗しました。", context: "server-error" })],
  ["ユーザのミュートの解除に失敗しました", msg({ message: "ユーザのミュートの解除に失敗しました。", context: "server-error" })],
  ["公式と誤認されるタグは使用できません", msg({ message: "公式と誤認されるタグは使用できません", context: "server-error" })],
  ["対象コメントは審査待ちではありません", msg({ message: "対象コメントは審査待ちではありません。", context: "server-error" })],
  ["生成されたメッセージが見つかりません", msg({ message: "生成されたメッセージが見つかりません", context: "server-error" })],
  ["画像のアップロードに失敗いたしました", msg({ message: "画像のアップロードに失敗いたしました", context: "server-error" })],
  ["異議申し立ての内容を入力してください", msg({ message: "異議申し立ての内容を入力してください。", context: "server-error" })],
  ["素材画像のアップロードに失敗しました", msg({ message: "素材画像のアップロードに失敗しました。", context: "server-error" })],
  ["自身の作成したスタンプではありません", msg({ message: "自身の作成したスタンプではありません", context: "server-error" })],
  ["規約違反により投稿が禁止されています", msg({ message: "規約違反により投稿が禁止されています", context: "server-error" })],
  ["AI判定のリクエストに失敗しました", msg({ message: "AI判定のリクエストに失敗しました", context: "server-error" })],
  ["AI判定の再依頼は1日3回までです", msg({ message: "AI判定の再依頼は1日3回までです", context: "server-error" })],
  ["AI判定を再リクエストできない理由", msg({ message: "AI判定を再リクエストできない理由", context: "server-error" })],
  ["このアカウントはすでに退会済みです", msg({ message: "このアカウントはすでに退会済みです。", context: "server-error" })],
  ["この表情を編集する権限がありません", msg({ message: "この表情を編集する権限がありません", context: "server-error" })],
  ["システム内部でエラーが発生しました", msg({ message: "システム内部でエラーが発生しました。", context: "server-error" })],
  ["シリーズの作品の削除に失敗しました", msg({ message: "シリーズの作品の削除に失敗しました。", context: "server-error" })],
  ["タグのミュートの解除に失敗しました", msg({ message: "タグのミュートの解除に失敗しました。", context: "server-error" })],
  ["フォルダの作品の削除に失敗しました", msg({ message: "フォルダの作品の削除に失敗しました。", context: "server-error" })],
  ["フォローできるタグは20個までです", msg({ message: "フォローできるタグは20個までです", context: "server-error" })],
  ["プロフィールが取得できませんでした", msg({ message: "プロフィールが取得できませんでした。", context: "server-error" })],
  ["操作するコイン数を指定してください", msg({ message: "操作するコイン数を指定してください。", context: "server-error" })],
  ["有効なサブスク契約が見つかりません", msg({ message: "有効なサブスク契約が見つかりません。", context: "server-error" })],
  ["生成の予約キャンセルに失敗しました", msg({ message: "生成の予約キャンセルに失敗しました。", context: "server-error" })],
  ["画像の取得中にエラーが発生しました", msg({ message: "画像の取得中にエラーが発生しました", context: "server-error" })],
  ["画像コンテンツの生成に失敗しました", msg({ message: "画像コンテンツの生成に失敗しました", context: "server-error" })],
  ["自分のシリーズにはいいねできません", msg({ message: "自分のシリーズにはいいねできません。", context: "server-error" })],
  ["AI判定の再依頼は現在できません", msg({ message: "AI判定の再依頼は現在できません", context: "server-error" })],
  ["IPアドレスの検証に失敗しました", msg({ message: "IPアドレスの検証に失敗しました", context: "server-error" })],
  ["この作品に対する権限がありません", msg({ message: "この作品に対する権限がありません", context: "server-error" })],
  ["この作品はすでにAI判定済みです", msg({ message: "この作品はすでにAI判定済みです", context: "server-error" })],
  ["この名前のモデルは追加できません", msg({ message: "この名前のモデルは追加できません", context: "server-error" })],
  ["ただいま一時的に停止しております", msg({ message: "ただいま一時的に停止しております。", context: "server-error" })],
  ["シリーズの並び替えに失敗しました", msg({ message: "シリーズの並び替えに失敗しました。", context: "server-error" })],
  ["シリーズの並び替え対象が不正です", msg({ message: "シリーズの並び替え対象が不正です。", context: "server-error" })],
  ["タグのフォロー解除に失敗しました", msg({ message: "タグのフォロー解除に失敗しました。", context: "server-error" })],
  ["フォルダのウォッチに失敗しました", msg({ message: "フォルダのウォッチに失敗しました。", context: "server-error" })],
  ["ユーザの設定の更新に失敗しました", msg({ message: "ユーザの設定の更新に失敗しました。", context: "server-error" })],
  ["ユーザー情報の取得に失敗しました", msg({ message: "ユーザー情報の取得に失敗しました。", context: "server-error" })],
  ["ランキング形式を選択してください", msg({ message: "ランキング形式を選択してください", context: "server-error" })],
  ["作品の画像が見つかりませんでした", msg({ message: "作品の画像が見つかりませんでした", context: "server-error" })],
  ["利用可能なコストが不足しています", msg({ message: "利用可能なコストが不足しています", context: "server-error" })],
  ["対象ユーザIDを指定してください", msg({ message: "対象ユーザIDを指定してください。", context: "server-error" })],
  ["既に異議申し立てを送信しています", msg({ message: "既に異議申し立てを送信しています。", context: "server-error" })],
  ["画像のアップロードに失敗しました", msg({ message: "画像のアップロードに失敗しました", context: "server-error" })],
  ["画像生成中にエラーが発生しました", msg({ message: "画像生成中にエラーが発生しました", context: "server-error" })],
  ["画像生成結果の保存に失敗しました", msg({ message: "画像生成結果の保存に失敗しました", context: "server-error" })],
  ["開催日時の設定が正しくありません", msg({ message: "開催日時の設定が正しくありません", context: "server-error" })],
  ["このヘッダー枠は持っていません", msg({ message: "このヘッダー枠は持っていません", context: "server-error" })],
  ["この作品のAI評価は作成中です", msg({ message: "この作品のAI評価は作成中です", context: "server-error" })],
  ["この作品のタグは編集できません", msg({ message: "この作品のタグは編集できません", context: "server-error" })],
  ["この作品はAI評価の対象外です", msg({ message: "この作品はAI評価の対象外です", context: "server-error" })],
  ["アカウントの作成に失敗しました", msg({ message: "アカウントの作成に失敗しました。", context: "server-error" })],
  ["アップスケールサイズが不正です", msg({ message: "アップスケールサイズが不正です", context: "server-error" })],
  ["コメントが見つかりませんでした", msg({ message: "コメントが見つかりませんでした。", context: "server-error" })],
  ["コメントのいいねに失敗しました", msg({ message: "コメントのいいねに失敗しました。", context: "server-error" })],
  ["コメント投稿が制限されています", msg({ message: "コメント投稿が制限されています。", context: "server-error" })],
  ["シリーズが見つかりませんでした", msg({ message: "シリーズが見つかりませんでした。", context: "server-error" })],
  ["スタンプが見つかりませんでした", msg({ message: "スタンプが見つかりませんでした。", context: "server-error" })],
  ["セッションの作成に失敗しました", msg({ message: "セッションの作成に失敗しました。", context: "server-error" })],
  ["タグを1つ以上設定してください", msg({ message: "タグを1つ以上設定してください", context: "server-error" })],
  ["パス情報が取得できませんでした", msg({ message: "パス情報が取得できませんでした", context: "server-error" })],
  ["ベース画像が設定されていません", msg({ message: "ベース画像が設定されていません", context: "server-error" })],
  ["ユーザIDの解析に失敗しました", msg({ message: "ユーザIDの解析に失敗しました。", context: "server-error" })],
  ["ユーザのフォローに失敗しました", msg({ message: "ユーザのフォローに失敗しました。", context: "server-error" })],
  ["ユーザのブロックに失敗しました", msg({ message: "ユーザのブロックに失敗しました。", context: "server-error" })],
  ["ユーザのミュートに失敗しました", msg({ message: "ユーザのミュートに失敗しました。", context: "server-error" })],
  ["ユーザーが見つかりませんでした", msg({ message: "ユーザーが見つかりませんでした。", context: "server-error" })],
  ["ユーザ情報の作成に失敗しました", msg({ message: "ユーザ情報の作成に失敗しました。", context: "server-error" })],
  ["ユーザ情報の取得に失敗しました", msg({ message: "ユーザ情報の取得に失敗しました", context: "server-error" })],
  ["予期しないエラーが発生しました", msg({ message: "予期しないエラーが発生しました", context: "server-error" })],
  ["予期しない不具合が発生しました", msg({ message: "予期しない不具合が発生しました。", context: "server-error" })],
  ["他ユーザの作品は編集できません", msg({ message: "他ユーザの作品は編集できません", context: "server-error" })],
  ["同じ画像が既に投稿されています", msg({ message: "同じ画像が既に投稿されています", context: "server-error" })],
  ["推薦作品が見つかりませんでした", msg({ message: "推薦作品が見つかりませんでした。", context: "server-error" })],
  ["決済URLの作成に失敗しました", msg({ message: "決済URLの作成に失敗しました。", context: "server-error" })],
  ["現在のパスワードが間違っている", msg({ message: "現在のパスワードが間違っている", context: "server-error" })],
  ["生成のキャンセルに失敗しました", msg({ message: "生成のキャンセルに失敗しました。", context: "server-error" })],
  ["生成結果が見つかりませんでした", msg({ message: "生成結果が見つかりませんでした", context: "server-error" })],
  ["画像URLが指定されていません", msg({ message: "画像URLが指定されていません", context: "server-error" })],
  ["自分のイベントは通報できません", msg({ message: "自分のイベントは通報できません", context: "server-error" })],
  ["自分の提案にはいいねできません", msg({ message: "自分の提案にはいいねできません", context: "server-error" })],
  ["自身の作品以外は削除できません", msg({ message: "自身の作品以外は削除できません。", context: "server-error" })],
  ["表情データの取得に失敗しました", msg({ message: "表情データの取得に失敗しました", context: "server-error" })],
  ["認証メールの送信に失敗しました", msg({ message: "認証メールの送信に失敗しました", context: "server-error" })],
  ["運営へのお知らせに失敗しました", msg({ message: "運営へのお知らせに失敗しました", context: "server-error" })],
  ["AI応答の生成に失敗しました", msg({ message: "AI応答の生成に失敗しました", context: "server-error" })],
  ["いまはモデルを追加できません", msg({ message: "いまはモデルを追加できません", context: "server-error" })],
  ["このイベントは終了しています", msg({ message: "このイベントは終了しています。", context: "server-error" })],
  ["この作品はすでに評価済みです", msg({ message: "この作品はすでに評価済みです", context: "server-error" })],
  ["この枠はコインでは買えません", msg({ message: "この枠はコインでは買えません", context: "server-error" })],
  ["この購入は取り消されています", msg({ message: "この購入は取り消されています", context: "server-error" })],
  ["キャラクターが見つかりません", msg({ message: "キャラクターが見つかりません", context: "server-error" })],
  ["コメントの作成に失敗しました", msg({ message: "コメントの作成に失敗しました。", context: "server-error" })],
  ["スタンプの作成に失敗しました", msg({ message: "スタンプの作成に失敗しました。", context: "server-error" })],
  ["スタンプの削除に失敗しました", msg({ message: "スタンプの削除に失敗しました。", context: "server-error" })],
  ["スタンプの更新に失敗しました", msg({ message: "スタンプの更新に失敗しました。", context: "server-error" })],
  ["スタンプの追加に失敗しました", msg({ message: "スタンプの追加に失敗しました。", context: "server-error" })],
  ["タグが最大個数に達しています", msg({ message: "タグが最大個数に達しています", context: "server-error" })],
  ["タグのミュートに失敗しました", msg({ message: "タグのミュートに失敗しました。", context: "server-error" })],
  ["フォルダの作成に失敗しました", msg({ message: "フォルダの作成に失敗しました。", context: "server-error" })],
  ["フォルダの削除に失敗しました", msg({ message: "フォルダの削除に失敗しました。", context: "server-error" })],
  ["フォルダの更新に失敗しました", msg({ message: "フォルダの更新に失敗しました。", context: "server-error" })],
  ["プレミアムコインが足りません", msg({ message: "プレミアムコインが足りません", context: "server-error" })],
  ["ユーザーの作成に失敗しました", msg({ message: "ユーザーの作成に失敗しました", context: "server-error" })],
  ["ユーザー情報を確認できません", msg({ message: "ユーザー情報を確認できません", context: "server-error" })],
  ["予約生成の削除に失敗しました", msg({ message: "予約生成の削除に失敗しました。", context: "server-error" })],
  ["処理中にエラーが発生しました", msg({ message: "処理中にエラーが発生しました", context: "server-error" })],
  ["動画生成の処理に失敗しました", msg({ message: "動画生成の処理に失敗しました。", context: "server-error" })],
  ["対象コメントが見つかりません", msg({ message: "対象コメントが見つかりません。", context: "server-error" })],
  ["生成メモの削除に失敗しました", msg({ message: "生成メモの削除に失敗しました。", context: "server-error" })],
  ["生成履歴の削除に失敗しました", msg({ message: "生成履歴の削除に失敗しました。", context: "server-error" })],
  ["素材画像の削除に失敗しました", msg({ message: "素材画像の削除に失敗しました。", context: "server-error" })],
  ["素材画像の取得に失敗しました", msg({ message: "素材画像の取得に失敗しました。", context: "server-error" })],
  ["1日の使用制限に達しました", msg({ message: "1日の使用制限に達しました", context: "server-error" })],
  ["LoRAとしては使えません", msg({ message: "LoRAとしては使えません", context: "server-error" })],
  ["コイン残高が不足しています", msg({ message: "コイン残高が不足しています。", context: "server-error" })],
  ["タイトルの文字数が不正です", msg({ message: "タイトルの文字数が不正です", context: "server-error" })],
  ["タグは5個まで設定できます", msg({ message: "タグは5個まで設定できます", context: "server-error" })],
  ["パスの無効化に失敗しました", msg({ message: "パスの無効化に失敗しました", context: "server-error" })],
  ["プランの反映に失敗しました", msg({ message: "プランの反映に失敗しました", context: "server-error" })],
  ["プランの取得に失敗しました", msg({ message: "プランの取得に失敗しました。", context: "server-error" })],
  ["メッセージが見つかりません", msg({ message: "メッセージが見つかりません", context: "server-error" })],
  ["メール認証リンクが無効です", msg({ message: "メール認証リンクが無効です", context: "server-error" })],
  ["モデル名を入力してください", msg({ message: "モデル名を入力してください", context: "server-error" })],
  ["ユーザの作成に失敗しました", msg({ message: "ユーザの作成に失敗しました", context: "server-error" })],
  ["不明なエラーが発生しました", msg({ message: "不明なエラーが発生しました", context: "server-error" })],
  ["作品が見つかりませんでした", msg({ message: "作品が見つかりませんでした", context: "server-error" })],
  ["作品への推しは終了しました", msg({ message: "作品への推しは終了しました", context: "server-error" })],
  ["回答の形が正しくありません", msg({ message: "回答の形が正しくありません。", context: "server-error" })],
  ["変更された項目はありません", msg({ message: "変更された項目はありません", context: "server-error" })],
  ["引く回数が正しくありません", msg({ message: "引く回数が正しくありません", context: "server-error" })],
  ["本文ファイルURLが空です", msg({ message: "本文ファイルURLが空です", context: "server-error" })],
  ["画像を判定できませんでした", msg({ message: "画像を判定できませんでした", context: "server-error" })],
  ["画像ファイルではありません", msg({ message: "画像ファイルではありません", context: "server-error" })],
  ["短期間に沢山報告しています", msg({ message: "短期間に沢山報告しています", context: "server-error" })],
  ["自作スタンプではありません", msg({ message: "自作スタンプではありません", context: "server-error" })],
  ["自分の提案は通報できません", msg({ message: "自分の提案は通報できません。", context: "server-error" })],
  ["過去の日時は指定できません", msg({ message: "過去の日時は指定できません", context: "server-error" })],
  ["この内容は提案できません", msg({ message: "この内容は提案できません", context: "server-error" })],
  ["イベントが見つかりません", msg({ message: "イベントが見つかりません", context: "server-error" })],
  ["スタンプが見つかりません", msg({ message: "スタンプが見つかりません", context: "server-error" })],
  ["トークンの生成に失敗した", msg({ message: "トークンの生成に失敗した。", context: "server-error" })],
  ["パスの保存に失敗しました", msg({ message: "パスの保存に失敗しました", context: "server-error" })],
  ["フリーコインが足りません", msg({ message: "フリーコインが足りません", context: "server-error" })],
  ["モデルとしては使えません", msg({ message: "モデルとしては使えません", context: "server-error" })],
  ["モデレータ情報が不正です", msg({ message: "モデレータ情報が不正です。", context: "server-error" })],
  ["主タグを入力してください", msg({ message: "主タグを入力してください", context: "server-error" })],
  ["作品の更新に失敗しました", msg({ message: "作品の更新に失敗しました", context: "server-error" })],
  ["元の画像が見つかりません", msg({ message: "元の画像が見つかりません", context: "server-error" })],
  ["画像が指定されていません", msg({ message: "画像が指定されていません", context: "server-error" })],
  ["画像が選択されていません", msg({ message: "画像が選択されていません", context: "server-error" })],
  ["画像の取得に失敗しました", msg({ message: "画像の取得に失敗しました", context: "server-error" })],
  ["空のコメントは出来ません", msg({ message: "空のコメントは出来ません。", context: "server-error" })],
  ["設定が存在しませんでした", msg({ message: "設定が存在しませんでした", context: "server-error" })],
  ["説明文の文字数が不正です", msg({ message: "説明文の文字数が不正です", context: "server-error" })],
  ["このバッジは選べません", msg({ message: "このバッジは選べません", context: "server-error" })],
  ["イベントIDが不正です", msg({ message: "イベントIDが不正です", context: "server-error" })],
  ["プロンプトが長すぎます", msg({ message: "プロンプトが長すぎます", context: "server-error" })],
  ["モデルが見つかりません", msg({ message: "モデルが見つかりません", context: "server-error" })],
  ["モデルの指定が不正です", msg({ message: "モデルの指定が不正です", context: "server-error" })],
  ["ユーザが見つかりません", msg({ message: "ユーザが見つかりません", context: "server-error" })],
  ["ユーザーIDが無効です", msg({ message: "ユーザーIDが無効です", context: "server-error" })],
  ["ユーザーが存在しません", msg({ message: "ユーザーが存在しません", context: "server-error" })],
  ["広告は月40件までです", msg({ message: "広告は月40件までです", context: "server-error" })],
  ["理由を入力してください", msg({ message: "理由を入力してください", context: "server-error" })],
  ["素材画像IDが無効です", msg({ message: "素材画像IDが無効です", context: "server-error" })],
  ["退会処理に失敗しました", msg({ message: "退会処理に失敗しました。", context: "server-error" })],
  ["送信者が見つかりません", msg({ message: "送信者が見つかりません", context: "server-error" })],
  ["いいねに失敗しました", msg({ message: "いいねに失敗しました。", context: "server-error" })],
  ["スタンプIDが空です", msg({ message: "スタンプIDが空です。", context: "server-error" })],
  ["スタンプが非公開です", msg({ message: "スタンプが非公開です。", context: "server-error" })],
  ["パスの取得に失敗した", msg({ message: "パスの取得に失敗した", context: "server-error" })],
  ["ユーザが存在しません", msg({ message: "ユーザが存在しません", context: "server-error" })],
  ["作品が見つかりません", msg({ message: "作品が見つかりません", context: "server-error" })],
  ["停止が見つかりません", msg({ message: "停止が見つかりません", context: "server-error" })],
  ["削除できない依頼です", msg({ message: "削除できない依頼です", context: "server-error" })],
  ["対象プランが不正です", msg({ message: "対象プランが不正です。", context: "server-error" })],
  ["提案が見つかりません", msg({ message: "提案が見つかりません", context: "server-error" })],
  ["日付の形式が不正です", msg({ message: "日付の形式が不正です", context: "server-error" })],
  ["無効な画像URLです", msg({ message: "無効な画像URLです", context: "server-error" })],
  ["生成履歴の保護の上限", msg({ message: "生成履歴の保護の上限", context: "server-error" })],
  ["画像URLが無効です", msg({ message: "画像URLが無効です", context: "server-error" })],
  ["表情が見つかりません", msg({ message: "表情が見つかりません", context: "server-error" })],
  ["違反が見つかりません", msg({ message: "違反が見つかりません", context: "server-error" })],
  ["いいねしていません", msg({ message: "いいねしていません。", context: "server-error" })],
  ["かけらが足りません", msg({ message: "かけらが足りません", context: "server-error" })],
  ["コインが足りません", msg({ message: "コインが足りません", context: "server-error" })],
  ["作品が存在しません", msg({ message: "作品が存在しません", context: "server-error" })],
  ["英語のつづりはアルファベットで入力してください", msg({ message: "英語のつづりはアルファベットで入力してください", context: "server-error" })],
  ["名前は2文字以上で入力してください", msg({ message: "名前は2文字以上で入力してください", context: "server-error" })],
  ["ログインが必要です", msg`ログインが必要です。ログインしてから、もう一度お試しください。`],
  ["リクエスト内容に問題があります", msg({ message: "リクエスト内容に問題があります。", context: "server-error" })],
  ["同意に失敗しました", msg({ message: "同意に失敗しました。", context: "server-error" })],
  ["存在しない履歴です", msg({ message: "存在しない履歴です。", context: "server-error" })],
  ["対象範囲が不正です", msg({ message: "対象範囲が不正です。", context: "server-error" })],
  ["提案IDが不正です", msg({ message: "提案IDが不正です", context: "server-error" })],
  ["既にいいね済みです", msg({ message: "既にいいね済みです。", context: "server-error" })],
  ["権限のない操作です", msg({ message: "権限のない操作です", context: "server-error" })],
  ["運営が確認済みです", msg({ message: "運営が確認済みです", context: "server-error" })],
  ["メモ作成数の上限", msg({ message: "メモ作成数の上限", context: "server-error" })],
  ["取引が多すぎます", msg({ message: "取引が多すぎます", context: "server-error" })],
  ["同時生成数の上限", msg({ message: "同時生成数の上限", context: "server-error" })],
  ["既に報告済みです", msg({ message: "既に報告済みです", context: "server-error" })],
  ["既に応答済みです", msg({ message: "既に応答済みです", context: "server-error" })],
  ["既に追加済みです", msg({ message: "既に追加済みです。", context: "server-error" })],
  ["権限がありません", msg({ message: "権限がありません", context: "server-error" })],
  ["購入が多すぎます", msg({ message: "購入が多すぎます", context: "server-error" })],
  ["配信終了日付", msg({ message: "配信終了日付", context: "server-error" })],
  ["上限", msg({ message: "上限", context: "server-error" })],
]

const loginUnconfirmedMessage = msg({
  message:
    "ログインを確認できませんでした。もう一度お試しください。続くときはページを再読み込みするか、ログインし直してください。",
  context: "server-error",
})

const invalidRequestMessage = msg({
  message: "リクエスト内容に問題があります。",
  context: "server-error",
})

const notFoundMessage = msg({
  message: "お探しのものが見つかりませんでした。",
  context: "server-error",
})

const busyMessage = msg({
  message: "アクセスが集中しています。少し待ってからもう一度お試しください。",
  context: "server-error",
})

const networkMessage = msg`通信に失敗しました。接続を確認して、もう一度お試しください。`

/**
 * 英語で届くエラー文。サーバーの決まった文（aipictors-system の interface/errors）と、ブラウザ・Firebase の通信の失敗。
 * ここに無い英語の文は、英語以外の画面では代わりの文になる
 */
const knownEnglishMessages: readonly [
  pattern: RegExp,
  descriptor: MessageDescriptor,
][] = [
  [/does not have valid authentication credentials/i, loginUnconfirmedMessage],
  [
    /^Login required$|^Unauthorized$/i,
    msg`ログインが必要です。ログインしてから、もう一度お試しください。`,
  ],
  [
    /does not have permission to execute/i,
    msg({ message: "権限がありません", context: "server-error" }),
  ],
  [/^Some requested entity was not found/i, notFoundMessage],
  [/^The client specified an invalid argument/i, invalidRequestMessage],
  [
    /overloaded|service is currently unavailable|deadline expired|resource has been exhausted|operation was aborted, typically/i,
    busyMessage,
  ],
  [/^Insufficient coins/i, msg({ message: "コインが足りません", context: "server-error" })],
  [
    /^Failed to fetch$|^Load failed|^NetworkError when attempting|connection appears to be offline|network connection was lost|auth\/network-request-failed|^network error$/i,
    networkMessage,
  ],
]

const trimEnd = (value: string) => value.trim().replace(/[。.\s]+$/u, "")

/** エラー文を元の日本語のまま保っておく場所（コードが文で原因を見分けるときに使う） */
export const ORIGINAL_MESSAGE_KEY = "originalMessage"

const KANA = /[\p{Script=Hiragana}\p{Script=Katakana}]/u

/**
 * 画面の言語で書かれた文とみなせるか。
 * 日本語・英語以外の画面では、英数字だけの文（英語の文・エラーのコード）と日本語の文を外す
 */
export const isScreenLanguageMessage = (locale: string, message: string) => {
  if (locale === DEFAULT_LOCALE) return containsJapanese(message)
  if (locale === "en") return !containsJapanese(message)
  // 中国語の漢字は日本語と見分けられないので、かなで見る
  const hasJapanese = locale.startsWith("zh")
    ? KANA.test(message)
    : containsJapanese(message)
  return !hasJapanese && /[^\p{ASCII}]/u.test(message)
}

/**
 * サーバーのエラー文を画面の言語にする。
 * 訳がなく、画面の言語でもない文は fallback（画面の言語の文）にする
 */
export const translateServerErrorMessage = (
  i18n: I18n,
  message: string,
  fallback: MessageDescriptor,
): string => {
  if (i18n.locale === DEFAULT_LOCALE && containsJapanese(message)) {
    return message
  }
  const descriptor = knownServerError(message)
  if (descriptor !== null) return i18n._(descriptor)
  return isScreenLanguageMessage(i18n.locale, message)
    ? message
    : i18n._(fallback)
}

// コメント欄では既知の文だけを表示し、通信例外の原文は出さない。
export function knownServerError(message: string) {
  const normalized = trimEnd(message)
  for (const [key, descriptor] of knownMessages) {
    // 短い文は別の文の一部に当たりやすいので、まるごと同じときだけ訳す
    if (normalized === key || (key.length >= 8 && normalized.includes(key))) {
      return descriptor
    }
  }
  for (const [pattern, descriptor] of knownEnglishMessages) {
    if (pattern.test(normalized)) return descriptor
  }
  return null
}

/** 訳のない日本語のエラー文の代わりに出す文 */
export const serverErrorFallbackMessage = msg({
  message: "エラーが発生しました。時間をおいてもう一度お試しください。",
  context: "server-error",
})

/**
 * Apollo のエラーの元の日本語の文（translateServerErrorMessage で置き換える前）。
 * コインの不足など、文でエラーの原因を見分けるコードはこれを使う
 */
export const getOriginalErrorMessage = (error: unknown): string => {
  if (typeof error !== "object" || error === null) return ""
  const { graphQLErrors, message } = error as {
    graphQLErrors?: readonly {
      message?: string
      extensions?: Record<string, unknown>
    }[]
    message?: unknown
  }
  if (Array.isArray(graphQLErrors) && graphQLErrors.length > 0) {
    return graphQLErrors
      .map((item) => {
        const original = item.extensions?.[ORIGINAL_MESSAGE_KEY]
        return typeof original === "string" ? original : (item.message ?? "")
      })
      .join("\n")
  }
  return typeof message === "string" ? message : ""
}
