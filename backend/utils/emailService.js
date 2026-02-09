// backend/utils/emailService.js
const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

/**
 * sendMail(options)
 * options: { to, subject, text, html, attachments }
 */
async function sendMail(options) {
  return transporter.sendMail(options);
}

module.exports = { sendMail };
