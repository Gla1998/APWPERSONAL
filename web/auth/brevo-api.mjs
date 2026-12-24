import { BrevoClient, Brevo, BrevoError } from '@getbrevo/brevo';


let brevoClient = undefined;

function createBrevoClient() {
    if (brevoClient) return
    brevoClient = new BrevoClient({
        apiKey: process.env.BREVO_API_KEY,
    });
}

export async function sendAuthEmail(receiverEmail) {
    createBrevoClient();

    try {
        return await sendEmail(receiverEmail);
    } catch (err) {
        if (err instanceof Brevo.UnauthorizedError) {
            console.error('Invalid API key');
        } else if (err instanceof Brevo.TooManyRequestsError) {
            const retryAfter = err.rawResponse.headers['retry-after'];
            console.error(`Rate limited. Retry after ${retryAfter}s`);
        } else if (err instanceof BrevoError) {
            console.error(`API error ${err.statusCode}:`, err.message);
        }
    }

    return undefined;
}

async function sendEmail(receiverEmail) {

    return await brevoClient.transactionalEmails.sendTransacEmail({
        htmlContent: "<html><head></head><body><p>Hello,</p>This is my first transactional email sent from Brevo.</p></body></html>",
        sender: {
            email: process.env.BREVO_SENDER_EMAIL,
            name: "RAWG GAMES",
        },
        subject: "Hello from Brevo!",
        to: [
            {
                email: receiverEmail,
                name: "John Doe",
            },
        ],
    });
}


