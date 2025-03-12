export const approvedApplicationTemplate = {
    subject: 'Geekle] 利用申請が承認されました',
    bodyTemplate: `
                    <p>Geekleをご利用いただきありがとうございます。</p>
                    <p>利用申請が承認されました。</p>

                    <a href="{{supplySiteUrl}}">[ホームURL]</a>からログインし、 サービスを開始してください。
                    <p>本メールは送信専用のアドレスです。</p>
                    <p>このメールに心当たりがない場合は、お問い合わせください。</p>


                    <p>-------------------</p>
                    <p>Geekle 運営事務局</p>
                    <p>141-0021 東京都品川区上大崎2-15-19</p>
                    <p>お問い合わせ メールアドレス ： contact@geekle.com</p>`
}