export const paymentDetailsNeededTemplate = {
    subject: '[Geekle] クレジットカードの登録が必要です',
    bodyTemplate: `
                    <p>Geekleをご利用いただきありがとうございます。</p>
                    <p>現在ご利用いただいている無料期間がまもなく終了します。</p>

                    <p>初回決済日: {{subscriptionStartDate}}</p>

                    <p>引き続きサービスをご利用いただくためには、カード登録が必要です。</p>
                    <p>以下のリンクからカード情報をご登録ください。</p>

                    <a href="{{paymentLink}}">[カード登録URL]</a>

                    <p>本メールは送信専用のアドレスです。</p>
                    <p>このメールに心当たりがない場合は、お問い合わせください。</p>


                    <p>-------------------</p>
                    <p>Geekle 運営事務局</p>
                    <p>141-0021 東京都品川区上大崎2-15-19</p>
                    <p>お問い合わせ メールアドレス ： contact@geekle.com</p>`
}
