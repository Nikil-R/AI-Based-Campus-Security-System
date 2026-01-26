const nodemailer = require('nodemailer');
const path = require('path');

// Configure the transporter
const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: process.env.EMAIL_PORT || 587,
    secure: false, // true for 465, false for other ports
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

/**
 * Send an email to the visitor with their QR code pass.
 * @param {string} toEmail - The visitor's email address.
 * @param {string} visitorName - The visitor's name.
 * @param {string} qrPath - The absolute path to the generated QR code image.
 * @param {string} token - The unique entry token.
 */
exports.sendVisitorQREmail = async (toEmail, visitorName, qrPath, token) => {
    try {
        const mailOptions = {
            from: `"Campus Security System" <${process.env.EMAIL_USER}>`,
            to: toEmail,
            subject: '✅ Visitor Request Approved - Your Campus Entry Pass',
            html: `
                <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #ddd; border-radius: 10px;">
                    <h2 style="color: #2563eb; text-align: center;">Campus Entry Approved</h2>
                    <p>Dear <strong>${visitorName}</strong>,</p>
                    <p>Your request for campus entry has been <strong>approved</strong>. Please find your digital entry pass (QR Code) attached to this email.</p>
                    
                    <div style="background: #f8fafc; padding: 15px; border-radius: 8px; margin: 20px 0; text-align: center;">
                        <p style="margin-bottom: 5px; font-size: 14px; color: #64748b;">Your Entry Token:</p>
                        <p style="font-size: 24px; font-weight: bold; color: #1e293b; letter-spacing: 2px;">${token}</p>
                    </div>

                    <p><strong>Important Instructions:</strong></p>
                    <ul>
                        <li>Keep this QR code ready on your phone when arriving at the gate.</li>
                        <li>This pass is valid for <strong>8 hours</strong> from now.</li>
                        <li>You will need to scan this code for both entry and exit.</li>
                    </ul>

                    <p style="color: #64748b; font-size: 12px; text-align: center; margin-top: 30px;">
                        This is an automated message. Please do not reply to this email.
                    </p>
                </div>
            `,
            attachments: [
                {
                    filename: 'entry_pass.png',
                    path: qrPath,
                    cid: 'qrcode' // Set cid for embedding if needed, or just keep as attachment
                }
            ]
        };

        const info = await transporter.sendMail(mailOptions);
        console.log('✅ Email sent: ' + info.response);
        return info;
    } catch (error) {
        console.error('❌ Error sending QR email:', error);
        throw error;
    }
};
