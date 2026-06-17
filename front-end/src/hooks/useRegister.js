import { useState, useRef, useEffect } from "react";
import emailjs from "@emailjs/browser";
import authService from "../services/authService";

const EMAILJS_SERVICE_ID  = process.env.REACT_APP_EMAILJS_SERVICE_ID  || "service_xxxxxxx";
const EMAILJS_TEMPLATE_ID = process.env.REACT_APP_EMAILJS_TEMPLATE_ID || "template_xxxxxxx";
const EMAILJS_PUBLIC_KEY  = process.env.REACT_APP_EMAILJS_PUBLIC_KEY  || "xxxxxxxxxxxxxxxxxxxx";

const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

export function useRegister() {
    const [step, setStep]       = useState(1);
    const [role, setRole]       = useState("customer");
    const [userId, setUserId]   = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError]     = useState("");
    const [success, setSuccess] = useState("");

    const [countdown, setCountdown] = useState(120);
    const timerRef    = useRef(null);
    const successTimer = useRef(null);

    const startCountdown = () => {
        setCountdown(120);
        clearInterval(timerRef.current);
        timerRef.current = setInterval(() => {
            setCountdown(prev => {
                if (prev <= 1) { clearInterval(timerRef.current); return 0; }
                return prev - 1;
            });
        }, 1000);
    };

    const flashSuccess = (msg, ms = 3000) => {
        clearTimeout(successTimer.current);
        setSuccess(msg);
        successTimer.current = setTimeout(() => setSuccess(""), ms);
    };

    useEffect(() => () => {
        clearInterval(timerRef.current);
        clearTimeout(successTimer.current);
    }, []);

    const formatTime = (s) =>
        `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;

    // Bước 1 → 2
    const goToInfo = () => {
        setError("");
        setSuccess("");   
        setStep(2);
    };

    // Bước 2
    const submitInfo = async (formData) => {
        setLoading(true);
        setError("");
        setSuccess("");   
        try {
            const otp_code = generateOTP();

            await emailjs.send(
                EMAILJS_SERVICE_ID,
                EMAILJS_TEMPLATE_ID,
                { to_email: formData.email, to_name: formData.full_name, otp_code },
                EMAILJS_PUBLIC_KEY
            );

            const res = await authService.register({ ...formData, role_id: role, otp_code });
            setUserId(res.data.data.userId);
            startCountdown();
            setStep(3);
        } catch (err) {
            if (err?.status !== undefined || err?.text !== undefined) {
                setError("Không gửi được email OTP. Kiểm tra lại EmailJS config.");
                return;
            }
            setError(err.response?.data?.message || "Có lỗi xảy ra. Thử lại nhé!");
        } finally {
            setLoading(false);
        }
    };

    // Bước 3
    const submitOTP = async (otp) => {
        if (otp.length < 6) {
            setError("Vui lòng nhập đủ 6 chữ số.");
            return false;
        }
        setLoading(true);
        setError("");
        try {
            await authService.verifyOTP(userId, otp);
            clearInterval(timerRef.current);
            flashSuccess(" Xác thực thành công! Chào mừng bạn đến CST Shop.", 3000);
            return true;
        } catch (err) {
            setError(err.response?.data?.message || "Mã OTP không đúng.");
            return false;
        } finally {
            setLoading(false);
        }
    };

    // Gửi lại OTP
    const resendOTP = async (email, full_name) => {
        if (countdown > 0) return;
        setLoading(true);
        setError("");
        try {
            const otp_code = generateOTP();

            await emailjs.send(
                EMAILJS_SERVICE_ID,
                EMAILJS_TEMPLATE_ID,
                { to_email: email, to_name: full_name, otp_code },
                EMAILJS_PUBLIC_KEY
            );

            await authService.resendOTP(userId, otp_code);
            startCountdown();
            flashSuccess("Mã OTP mới đã được gửi!", 3000);
        } catch (err) {
            setError("Không thể gửi lại OTP. Thử lại sau.");
        } finally {
            setLoading(false);
        }
    };

    return {
        step, role_id: role, setRole, loading, error, success,
        countdown, formatTime,
        goToInfo, submitInfo, submitOTP, resendOTP,
    };
}