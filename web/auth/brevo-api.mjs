import { BrevoClient, Brevo, BrevoError } from '@getbrevo/brevo';

let brevoClient = undefined;

function createBrevoClient() {
    if (brevoClient) return
    brevoClient = new BrevoClient({
        apiKey: process.env.BREVO_API_KEY,
    });
}

export async function sendAuthEmail(receiverEmail, otpCode) {
    createBrevoClient();

    try {
        console.log("send email to: " + receiverEmail)
        return await sendEmail(receiverEmail, otpCode);
    } catch (err) {
        if (err instanceof Brevo.UnauthorizedError) {
            console.error('Invalid API key');
        } else if (err instanceof Brevo.TooManyRequestsError) {
            const retryAfter = err.rawResponse.headers['retry-after'];
            console.error(`Rate limited. Retry after ${retryAfter}s`);
        } else if (err instanceof BrevoError) {
            console.error(`API error ${err.statusCode}:`, err.message);
        }
        console.log(err)
    }

    return undefined;
}

async function sendEmail(receiverEmail, otp) {
    return await brevoClient.transactionalEmails.sendTransacEmail({
        htmlContent: `
         <html lang="en">
            <body style="font-family: Arial, sans-serif; color: #222; padding: 24px;">
            <h1 style="font-size: 22px;">Your verification code</h1>
            <p>Enter this code to finish signing in:</p>
            <p style="font-size: 28px; font-weight: bold; letter-spacing: 6px;">
                ${otp}
            </p>
            <p><a href="${process.env.BASE_PATH}/login/verify">Open the verification page</a></p>
            <p>If you didn’t request this code, you can ignore this email.</p>
            </body>
        </html>`,
        sender: {
            email: process.env.BREVO_SENDER_EMAIL,
            name: "RAWG GAMES",
        },
        subject: "Finish your RAWG Games login process!",
        to: [
            {
                email: receiverEmail,
                name: "John Doe",
            },
        ],
    });
}


