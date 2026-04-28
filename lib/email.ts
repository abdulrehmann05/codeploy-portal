import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: Number(process.env.SMTP_PORT) === 465,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export async function sendInviteEmail({
  to,
  inviteUrl,
}: {
  to: string;
  inviteUrl: string;
}) {
  await transporter.sendMail({
    from: process.env.SMTP_FROM,
    to,
    subject: 'You\'re invited to Codeploy Client Portal',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        </head>
        <body style="margin:0;padding:0;background-color:#121212;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
          <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#121212;padding:40px 20px;">
            <tr>
              <td align="center">
                <table width="560" cellpadding="0" cellspacing="0" style="background-color:#1A1A1A;border-radius:16px;border:1px solid #272727;overflow:hidden;">
                  <tr>
                    <td style="padding:32px 40px 24px;border-bottom:1px solid #272727;">
                      <table cellpadding="0" cellspacing="0">
                        <tr>
                          <td>
                            <div style="width:36px;height:36px;background-color:#F9A619;border-radius:8px;display:inline-block;text-align:center;line-height:36px;font-weight:900;font-size:16px;color:#121212;">C</div>
                          </td>
                          <td style="padding-left:10px;">
                            <p style="margin:0;font-size:16px;font-weight:700;color:#ffffff;">Codeploy</p>
                            <p style="margin:0;font-size:11px;color:#555555;">Client Portal</p>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:40px;">
                      <h1 style="margin:0 0 12px;font-size:22px;font-weight:900;color:#ffffff;letter-spacing:-0.3px;">
                        You've been invited 🎉
                      </h1>
                      <p style="margin:0 0 24px;font-size:14px;color:#9E9E9E;line-height:1.6;">
                        The Codeploy team has invited you to access your Client Portal — your central hub for managing services, submitting requests, viewing invoices, and communicating with the team.
                      </p>
                      <table cellpadding="0" cellspacing="0" style="margin-bottom:32px;">
                        <tr>
                          <td style="background-color:#F9A619;border-radius:12px;">
                            <a href="${inviteUrl}" style="display:inline-block;padding:14px 32px;font-size:14px;font-weight:700;color:#212121;text-decoration:none;">
                              Accept Invitation →
                            </a>
                          </td>
                        </tr>
                      </table>
                      <p style="margin:0 0 8px;font-size:12px;color:#555555;">Or copy and paste this link into your browser:</p>
                      <p style="margin:0;font-size:12px;color:#F9A619;word-break:break-all;">${inviteUrl}</p>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:20px 40px;border-top:1px solid #272727;">
                      <p style="margin:0;font-size:11px;color:#444444;line-height:1.6;">If you did not expect this email, you can safely ignore it.</p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `,
  });
}

export async function sendInvoiceEmail({
  to,
  clientName,
  invoiceNumber,
  title,
  amount,
  dueDate,
  invoiceUrl,
}: {
  to: string;
  clientName: string;
  invoiceNumber: string;
  title: string;
  amount: string;
  dueDate: string;
  invoiceUrl: string;
}) {
  await transporter.sendMail({
    from: process.env.SMTP_FROM,
    to,
    subject: `New Invoice #${invoiceNumber} from Codeploy`,
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        </head>
        <body style="margin:0;padding:0;background-color:#121212;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
          <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#121212;padding:40px 20px;">
            <tr>
              <td align="center">
                <table width="560" cellpadding="0" cellspacing="0" style="background-color:#1A1A1A;border-radius:16px;border:1px solid #272727;overflow:hidden;">
                  <tr>
                    <td style="padding:32px 40px 24px;border-bottom:1px solid #272727;">
                      <table cellpadding="0" cellspacing="0">
                        <tr>
                          <td>
                            <div style="width:36px;height:36px;background-color:#F9A619;border-radius:8px;display:inline-block;text-align:center;line-height:36px;font-weight:900;font-size:16px;color:#121212;">C</div>
                          </td>
                          <td style="padding-left:10px;">
                            <p style="margin:0;font-size:16px;font-weight:700;color:#ffffff;">Codeploy</p>
                            <p style="margin:0;font-size:11px;color:#555555;">Client Portal</p>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:40px;">
                      <h1 style="margin:0 0 12px;font-size:22px;font-weight:900;color:#ffffff;letter-spacing:-0.3px;">New Invoice from Codeploy</h1>
                      <p style="margin:0 0 24px;font-size:14px;color:#9E9E9E;line-height:1.6;">
                        Hi ${clientName}, a new invoice has been created for you. Please review the details below and submit your payment at your earliest convenience.
                      </p>
                      <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#212121;border:1px solid #272727;border-radius:12px;margin-bottom:28px;">
                        <tr>
                          <td style="padding:20px 24px;">
                            <table width="100%" cellpadding="0" cellspacing="0">
                              <tr>
                                <td style="padding-bottom:16px;">
                                  <p style="margin:0 0 4px;font-size:11px;color:#555555;text-transform:uppercase;letter-spacing:1px;">Invoice</p>
                                  <p style="margin:0;font-size:15px;font-weight:700;color:#ffffff;">#${invoiceNumber}</p>
                                </td>
                                <td align="right" style="padding-bottom:16px;">
                                  <p style="margin:0 0 4px;font-size:11px;color:#555555;text-transform:uppercase;letter-spacing:1px;">Amount Due</p>
                                  <p style="margin:0;font-size:24px;font-weight:900;color:#F9A619;">${amount}</p>
                                </td>
                              </tr>
                              <tr>
                                <td style="padding-top:16px;border-top:1px solid #2A2A2A;">
                                  <p style="margin:0 0 4px;font-size:11px;color:#555555;text-transform:uppercase;letter-spacing:1px;">Description</p>
                                  <p style="margin:0;font-size:13px;color:#9E9E9E;">${title}</p>
                                </td>
                                <td align="right" style="padding-top:16px;border-top:1px solid #2A2A2A;">
                                  <p style="margin:0 0 4px;font-size:11px;color:#555555;text-transform:uppercase;letter-spacing:1px;">Due Date</p>
                                  <p style="margin:0;font-size:13px;color:#ffffff;font-weight:500;">${dueDate}</p>
                                </td>
                              </tr>
                            </table>
                          </td>
                        </tr>
                      </table>
                      <table cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
                        <tr>
                          <td style="background-color:#F9A619;border-radius:12px;">
                            <a href="${invoiceUrl}" style="display:inline-block;padding:14px 32px;font-size:14px;font-weight:700;color:#212121;text-decoration:none;">View Invoice & Pay →</a>
                          </td>
                        </tr>
                      </table>
                      <p style="margin:0;font-size:13px;color:#555555;line-height:1.6;">
                        Once you've made the payment, please upload your payment screenshot in the portal so we can confirm and mark your invoice as paid.
                      </p>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:20px 40px;border-top:1px solid #272727;">
                      <p style="margin:0;font-size:11px;color:#444444;line-height:1.6;">If you have any questions, please reply to this email or message us directly in the portal.</p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `,
  });
}

export async function sendOverdueReminderEmail({
  to,
  clientName,
  invoiceNumber,
  amount,
  dueDate,
  invoiceUrl,
  daysOverdue,
}: {
  to: string;
  clientName: string;
  invoiceNumber: string;
  amount: string;
  dueDate: string;
  invoiceUrl: string;
  daysOverdue: number;
}) {
  await transporter.sendMail({
    from: process.env.SMTP_FROM,
    to,
    subject: `Payment Reminder — Invoice #${invoiceNumber} is overdue`,
    html: `
      <!DOCTYPE html>
      <html>
        <head><meta charset="utf-8" /></head>
        <body style="margin:0;padding:0;background-color:#121212;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
          <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#121212;padding:40px 20px;">
            <tr>
              <td align="center">
                <table width="560" cellpadding="0" cellspacing="0" style="background-color:#1A1A1A;border-radius:16px;border:1px solid #272727;overflow:hidden;">
                  <tr>
                    <td style="padding:32px 40px 24px;border-bottom:1px solid #272727;">
                      <table cellpadding="0" cellspacing="0">
                        <tr>
                          <td>
                            <div style="width:36px;height:36px;background-color:#F9A619;border-radius:8px;display:inline-block;text-align:center;line-height:36px;font-weight:900;font-size:16px;color:#121212;">C</div>
                          </td>
                          <td style="padding-left:10px;">
                            <p style="margin:0;font-size:16px;font-weight:700;color:#ffffff;">Codeploy</p>
                            <p style="margin:0;font-size:11px;color:#555555;">Client Portal</p>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:40px;">
                      <div style="background-color:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.2);border-radius:10px;padding:12px 16px;margin-bottom:24px;">
                        <p style="margin:0;font-size:12px;font-weight:700;color:#EF4444;">⚠️ Payment ${daysOverdue} days overdue</p>
                      </div>
                      <h1 style="margin:0 0 12px;font-size:22px;font-weight:900;color:#ffffff;">Hi ${clientName},</h1>
                      <p style="margin:0 0 24px;font-size:14px;color:#9E9E9E;line-height:1.6;">
                        This is a reminder that invoice <strong style="color:#fff;">#${invoiceNumber}</strong> for <strong style="color:#F9A619;">${amount}</strong> was due on <strong style="color:#fff;">${dueDate}</strong> and is now ${daysOverdue} days overdue.
                      </p>
                      <table cellpadding="0" cellspacing="0" style="margin-bottom:32px;">
                        <tr>
                          <td style="background-color:#F9A619;border-radius:12px;">
                            <a href="${invoiceUrl}" style="display:inline-block;padding:14px 32px;font-size:14px;font-weight:700;color:#212121;text-decoration:none;">View Invoice & Pay →</a>
                          </td>
                        </tr>
                      </table>
                      <p style="margin:0;font-size:13px;color:#555555;line-height:1.6;">
                        If you have already made the payment, please upload your payment screenshot in the portal so we can update your invoice status.
                      </p>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:20px 40px;border-top:1px solid #272727;">
                      <p style="margin:0;font-size:11px;color:#444444;">If you have any questions, please reply to this email or message us directly in the portal.</p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `,
  });
}

// ─── NEW MESSAGE NOTIFICATION ─────────────────────────────────────────────────

export async function sendNewMessageEmail({
  to,
  recipientName,
  senderName,
  messagePreview,
  threadUrl,
}: {
  to: string;
  recipientName: string;
  senderName: string;
  messagePreview: string;
  threadUrl: string;
}) {
  await transporter.sendMail({
    from: process.env.SMTP_FROM,
    to,
    subject: `New message from ${senderName} — Codeploy Portal`,
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        </head>
        <body style="margin:0;padding:0;background-color:#121212;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
          <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#121212;padding:40px 20px;">
            <tr>
              <td align="center">
                <table width="560" cellpadding="0" cellspacing="0" style="background-color:#1A1A1A;border-radius:16px;border:1px solid #272727;overflow:hidden;">

                  <!-- Header -->
                  <tr>
                    <td style="padding:32px 40px 24px;border-bottom:1px solid #272727;">
                      <table cellpadding="0" cellspacing="0">
                        <tr>
                          <td>
                            <div style="width:36px;height:36px;background-color:#F9A619;border-radius:8px;display:inline-block;text-align:center;line-height:36px;font-weight:900;font-size:16px;color:#121212;">C</div>
                          </td>
                          <td style="padding-left:10px;">
                            <p style="margin:0;font-size:16px;font-weight:700;color:#ffffff;">Codeploy</p>
                            <p style="margin:0;font-size:11px;color:#555555;">Client Portal</p>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>

                  <!-- Body -->
                  <tr>
                    <td style="padding:40px;">
                      <h1 style="margin:0 0 8px;font-size:22px;font-weight:900;color:#ffffff;letter-spacing:-0.3px;">
                        New message 💬
                      </h1>
                      <p style="margin:0 0 24px;font-size:14px;color:#9E9E9E;line-height:1.6;">
                        Hi ${recipientName}, you have a new message from <strong style="color:#fff;">${senderName}</strong>.
                      </p>

                      <!-- Message preview box -->
                      <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
                        <tr>
                          <td style="background-color:#212121;border:1px solid #272727;border-left:3px solid #F9A619;border-radius:0 12px 12px 0;padding:16px 20px;">
                            <p style="margin:0 0 6px;font-size:11px;color:#555555;text-transform:uppercase;letter-spacing:1px;">${senderName}</p>
                            <p style="margin:0;font-size:14px;color:#9E9E9E;line-height:1.6;font-style:italic;">
                              &ldquo;${messagePreview}${messagePreview.length >= 200 ? '...' : ''}&rdquo;
                            </p>
                          </td>
                        </tr>
                      </table>

                      <!-- CTA Button -->
                      <table cellpadding="0" cellspacing="0">
                        <tr>
                          <td style="background-color:#F9A619;border-radius:12px;">
                            <a href="${threadUrl}" style="display:inline-block;padding:14px 32px;font-size:14px;font-weight:700;color:#212121;text-decoration:none;">
                              View Message →
                            </a>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>

                  <!-- Footer -->
                  <tr>
                    <td style="padding:20px 40px;border-top:1px solid #272727;">
                      <p style="margin:0;font-size:11px;color:#444444;line-height:1.6;">
                        You're receiving this because you have an active conversation in the Codeploy Client Portal. Log in to reply.
                      </p>
                    </td>
                  </tr>

                </table>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `,
  });
}