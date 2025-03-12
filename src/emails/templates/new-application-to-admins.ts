
export const newApplicationToAdminsTemplate = {
    subject: '[Geekle] 利用申請を受領しました',
    bodyTemplate: `
                    <p>Geekleをご利用いただきありがとうございます。</p>
                    <p>企業から利用申請が届いています。</p>
                    <p>承認または却下の対応が必要です。</p>

                    <p>企業名: {{companyName}}</p>
                    <p>申請日: {{applicationDate}}</p>
                    <p>詳細: <a href="{{applicationDetailsUrl}}">[URL]</a></p>

                    <p>本メールは送信専用のアドレスです。</p>
                    <p>このメールに心当たりがない場合は、お問い合わせください。</p>

                    
                    <p>-------------------</p>
                    <p>Geekle 運営事務局</p>
                    <p>141-0021 東京都品川区上大崎2-15-19</p>
                    <p>お問い合わせ メールアドレス ： contact@geekle.com</p>`
}