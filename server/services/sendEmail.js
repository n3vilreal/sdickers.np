const nodemailer = require("nodemailer");
const sendEmail = async (options)=>{
    var transporter = nodemailer.createTransport({
        service:'gmail',
        auth:{
            user : process.env.EMAIL_USER,
            pass : process.env.EMAIL_PASS,
        },
    });
    const mailoptions={
        from:`Merci Nepal <${process.env.EMAIL_USER || "merci.np@gmail.com"}>`,
        to: options.email,
        subject:options.subject,
        text:options.message,
    };
    await transporter.sendMail(mailoptions);
};
module.exports = sendEmail;