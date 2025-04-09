export const paymentFailedTemplate = {
    subject: (invoiceId: string) => `[Geekle] ${invoiceId}の支払いに失敗しました`,
    bodyTemplate: `
                    <p>Geekleをご利用いただきありがとうございます。</p>
                    <p>月次のお支払いの確認ができておりません。</p>

                    <p>お手数ですが、以下のリンクからカード情報を再登録してください。</p>
                    <a href="{{paymentLink}}">[カード再登録URL]</a>

                    <p>本メールは送信専用のアドレスです。</p>
                    <p>このメールに心当たりがない場合は、お問い合わせください。</p>


                    <p>-------------------</p>
                    <p>Geekle 運営事務局</p>
                    <p>141-0021 東京都品川区上大崎2-15-19</p>
                    <p>お問い合わせ メールアドレス ： contact@geekle.com</p>`
};