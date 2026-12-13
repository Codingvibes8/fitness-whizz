import { Resend } from 'resend';
import { formatInTimeZone } from 'date-fns-tz';

const resend = new Resend(process.env.RESEND_API_KEY);

interface BookingEmailData {
  clientName: string;
  clientEmail: string;
  coachName: string;
  serviceTitle: string;
  startTimeUtc: Date;
  endTimeUtc: Date;
  coachTimezone: string;
  locationType: string;
  address?: string;
  videoLink?: string;
  manageToken: string;
  appUrl: string;
}

function generateICSContent(data: BookingEmailData): string {
  const startTime = formatInTimeZone(data.startTimeUtc, 'UTC', "yyyyMMdd'T'HHmmss'Z'");
  const endTime = formatInTimeZone(data.endTimeUtc, 'UTC', "yyyyMMdd'T'HHmmss'Z'");
  const now = formatInTimeZone(new Date(), 'UTC', "yyyyMMdd'T'HHmmss'Z'");

  const location = data.locationType === 'ONLINE' 
    ? data.videoLink || 'Virtual Session'
    : data.address || 'In-Person Session';

  const description = `
${data.serviceTitle} with ${data.coachName}

Date: ${formatInTimeZone(data.startTimeUtc, data.coachTimezone, 'EEEE, MMMM d, yyyy')}
Time: ${formatInTimeZone(data.startTimeUtc, data.coachTimezone, 'h:mm a')} - ${formatInTimeZone(data.endTimeUtc, data.coachTimezone, 'h:mm a')} (${data.coachTimezone})
Location: ${location}

Manage your booking: ${data.appUrl}/manage/${data.manageToken}
  `.trim();

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//FitnessWhizz//Booking System//EN',
    'METHOD:REQUEST',
    `UID:${data.manageToken}@fitnesswhizz.com`,
    `DTSTAMP:${now}`,
    `DTSTART:${startTime}`,
    `DTEND:${endTime}`,
    `SUMMARY:${data.serviceTitle} with ${data.coachName}`,
    `DESCRIPTION:${description.replace(/\n/g, '\\n')}`,
    `LOCATION:${location}`,
    'STATUS:CONFIRMED',
    'SEQUENCE:0',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export async function sendBookingConfirmationEmail(data: BookingEmailData): Promise<void> {
  const icsContent = generateICSContent(data);
  const icsBuffer = Buffer.from(icsContent);

  const startTimeLocal = formatInTimeZone(data.startTimeUtc, data.coachTimezone, 'EEEE, MMMM d, yyyy \'at\' h:mm a');
  const endTimeLocal = formatInTimeZone(data.endTimeUtc, data.coachTimezone, 'h:mm a');

  const locationInfo = data.locationType === 'ONLINE'
    ? `<p><strong>Video Link:</strong> <a href="${data.videoLink}" style="color: #10B981;">${data.videoLink}</a></p>`
    : `<p><strong>Location:</strong> ${data.address}</p>`;

  await resend.emails.send({
    from: 'FitnessWhizz <bookings@fitnesswhizz.com>',
    to: data.clientEmail,
    subject: `Booking Confirmed: ${data.serviceTitle} with ${data.coachName}`,
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; line-height: 1.6; color: #191c1e; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden;">
            <div style="background: #10B981; padding: 24px; text-align: center;">
              <h1 style="color: #ffffff; margin: 0; font-family: 'Lexend', sans-serif; font-size: 24px; font-weight: 700;">Booking Confirmed! ✓</h1>
            </div>
            
            <div style="padding: 24px;">
              <p style="font-size: 16px; margin-top: 0;">Hi ${data.clientName},</p>
              
              <p style="font-size: 16px;">Your session with <strong>${data.coachName}</strong> has been confirmed. Here are the details:</p>
              
              <div style="background: #f7f9fb; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin: 24px 0;">
                <h2 style="font-family: 'Lexend', sans-serif; font-size: 18px; font-weight: 600; margin: 0 0 16px 0; color: #191c1e;">${data.serviceTitle}</h2>
                
                <div style="display: flex; flex-direction: column; gap: 12px;">
                  <div style="display: flex; align-items: center; gap: 12px;">
                    <span style="width: 20px; color: #10B981;">📅</span>
                    <span style="font-size: 14px; color: #3c4a42;">${startTimeLocal} – ${endTimeLocal}</span>
                  </div>
                  ${locationInfo}
                  <div style="display: flex; align-items: center; gap: 12px;">
                    <span style="width: 20px; color: #10B981;">⏱</span>
                    <span style="font-size: 14px; color: #3c4a42;">${data.serviceTitle.includes('60') ? '60' : data.serviceTitle.includes('45') ? '45' : data.serviceTitle.includes('30') ? '30' : data.serviceTitle.includes('15') ? '15' : '90'} minute session</span>
                  </div>
                </div>
              </div>

              <div style="text-align: center; margin: 32px 0;">
                <a href="${data.appUrl}/manage/${data.manageToken}" style="display: inline-block; background: #10B981; color: #ffffff; padding: 14px 28px; border-radius: 9999px; font-weight: 600; font-size: 14px; text-decoration: none; font-family: 'Plus Jakarta Sans', sans-serif;">
                  Manage Booking
                </a>
              </div>

              <p style="font-size: 14px; color: #64748b; margin: 0;">
                You can reschedule or cancel up to 24 hours before your session using the link above.
                <br><br>
                We've attached a calendar file (.ics) to this email so you can add it to your calendar automatically.
              </p>
            </div>
            
            <div style="background: #f7f9fb; border-top: 1px solid #e2e8f0; padding: 16px 24px; text-align: center;">
              <p style="font-size: 12px; color: #64748b; margin: 0;">
                Questions? Contact ${data.coachName} or reply to this email.
              </p>
            </div>
          </div>
        </body>
      </html>
    `,
    attachments: [
      {
        filename: `booking-${data.manageToken}.ics`,
        content: icsBuffer,
      },
    ],
  });
}

export async function sendBookingCancellationEmail(data: BookingEmailData & { refundAmount?: number }): Promise<void> {
  const startTimeLocal = formatInTimeZone(data.startTimeUtc, data.coachTimezone, 'EEEE, MMMM d, yyyy \'at\' h:mm a');

  await resend.emails.send({
    from: 'FitnessWhizz <bookings@fitnesswhizz.com>',
    to: data.clientEmail,
    subject: `Booking Cancelled: ${data.serviceTitle} with ${data.coachName}`,
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; line-height: 1.6; color: #191c1e; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden;">
            <div style="background: #ba1a1a; padding: 24px; text-align: center;">
              <h1 style="color: #ffffff; margin: 0; font-family: 'Lexend', sans-serif; font-size: 24px; font-weight: 700;">Booking Cancelled</h1>
            </div>
            
            <div style="padding: 24px;">
              <p style="font-size: 16px; margin-top: 0;">Hi ${data.clientName},</p>
              
              <p style="font-size: 16px;">Your session with <strong>${data.coachName}</strong> has been cancelled.</p>
              
              <div style="background: #f7f9fb; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin: 24px 0;">
                <h2 style="font-family: 'Lexend', sans-serif; font-size: 18px; font-weight: 600; margin: 0 0 16px 0; color: #191c1e;">${data.serviceTitle}</h2>
                <p style="font-size: 14px; color: #3c4a42; margin: 0;">Was scheduled for: ${startTimeLocal}</p>
              </div>

              ${data.refundAmount ? `
                <p style="font-size: 14px; color: #10B981; font-weight: 600;">
                  A refund of ${data.refundAmount / 100} has been processed and will appear in your account within 5-10 business days.
                </p>
              ` : ''}

              <div style="text-align: center; margin: 32px 0;">
                <a href="${data.appUrl}/${data.manageToken}" style="display: inline-block; background: #10B981; color: #ffffff; padding: 14px 28px; border-radius: 9999px; font-weight: 600; font-size: 14px; text-decoration: none; font-family: 'Plus Jakarta Sans', sans-serif;">
                  Book Another Session
                </a>
              </div>
            </div>
          </div>
        </body>
      </html>
    `,
  });
}

export async function sendBookingReminderEmail(data: BookingEmailData): Promise<void> {
  const startTimeLocal = formatInTimeZone(data.startTimeUtc, data.coachTimezone, 'EEEE, MMMM d, yyyy \'at\' h:mm a');
  const endTimeLocal = formatInTimeZone(data.endTimeUtc, data.coachTimezone, 'h:mm a');

  const locationInfo = data.locationType === 'ONLINE'
    ? `<p><strong>Video Link:</strong> <a href="${data.videoLink}" style="color: #10B981;">Join Video Call</a></p>`
    : `<p><strong>Location:</strong> ${data.address}</p>`;

  await resend.emails.send({
    from: 'FitnessWhizz <bookings@fitnesswhizz.com>',
    to: data.clientEmail,
    subject: `Reminder: ${data.serviceTitle} with ${data.coachName} tomorrow`,
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; line-height: 1.6; color: #191c1e; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden;">
            <div style="background: #10B981; padding: 24px; text-align: center;">
              <h1 style="color: #ffffff; margin: 0; font-family: 'Lexend', sans-serif; font-size: 24px; font-weight: 700;">Session Reminder ⏰</h1>
            </div>
            
            <div style="padding: 24px;">
              <p style="font-size: 16px; margin-top: 0;">Hi ${data.clientName},</p>
              
              <p style="font-size: 16px;">Just a reminder that your session with <strong>${data.coachName}</strong> is tomorrow!</p>
              
              <div style="background: #f7f9fb; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin: 24px 0;">
                <h2 style="font-family: 'Lexend', sans-serif; font-size: 18px; font-weight: 600; margin: 0 0 16px 0; color: #191c1e;">${data.serviceTitle}</h2>
                
                <div style="display: flex; flex-direction: column; gap: 12px;">
                  <div style="display: flex; align-items: center; gap: 12px;">
                    <span style="width: 20px; color: #10B981;">📅</span>
                    <span style="font-size: 14px; color: #3c4a42;">${startTimeLocal} – ${endTimeLocal}</span>
                  </div>
                  ${locationInfo}
                </div>
              </div>

              <div style="text-align: center; margin: 32px 0;">
                <a href="${data.appUrl}/manage/${data.manageToken}" style="display: inline-block; background: #10B981; color: #ffffff; padding: 14px 28px; border-radius: 9999px; font-weight: 600; font-size: 14px; text-decoration: none; font-family: 'Plus Jakarta Sans', sans-serif;">
                  View Details
                </a>
              </div>
            </div>
          </div>
        </body>
      </html>
    `,
  });
}