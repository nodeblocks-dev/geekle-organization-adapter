
export const paymentCompleteTemplate = {
    subject: (invoiceId: string) => `[Geekle] ${invoiceId} の支払いが完了しました`,
    bodyTemplate: `
                    <p>Geekleをご利用いただきありがとうございます。</p>
                    <p>月次お支払いが完了しましたので、お知らせいたします。</p>

                    <p>詳細は以下のリンクからご確認ください。</p>
                    <a href="{{invoiceLink}}">{{invoiceLink}}</a>

                    <p>本メールは送信専用のアドレスです。</p>
                    <p>このメールに心当たりがない場合は、お問い合わせください。</p>


                    <p>-------------------</p>
                    <p>Geekle 運営事務局</p>
                    <p>141-0021 東京都品川区上大崎2-15-19</p>
                    <p>お問い合わせ メールアドレス ： contact@geekle.com</p>`
}