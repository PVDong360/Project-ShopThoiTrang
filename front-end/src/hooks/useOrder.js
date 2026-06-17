import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import orderService from "../services/orderService";

export default function useOrder() {
    const navigate = useNavigate();

    const [modal, setModal] = useState(null);   //buy/rent
    const [submitting, setSubmitting] = useState(false);
    const [orderError, setOrderError] = useState(null);

    const isLoggedIn = () => !!localStorage.getItem("cst_token");

    const openBuyModal = useCallback((product) => {
        if (!isLoggedIn()) { navigate("/login"); return; }
        setOrderError(null);
        setModal({ type: "buy", product });
    }, [navigate]);

    const openRentModal = useCallback((product) => {
        if (!isLoggedIn()) { navigate("/login"); return; }
        setOrderError(null);
        setModal({ type: "rent", product });
    }, [navigate]);

    const closeModal = useCallback(() => {
        if (submitting) return; 
        setModal(null);
        setOrderError(null);
    }, [submitting]);

    // mua
    const confirmBuy = useCallback(async (payload, onSuccess) => {
        if (!modal?.product) return;
        setSubmitting(true);
        setOrderError(null);
        try {
            const res = await orderService.buyNow({
                product_id: modal.product.id,
                variant_id: payload.variant_id || undefined,
                quantity: payload.quantity,
                address_receive: payload.address_receive,
            });
            setModal(null);
            onSuccess?.(`🛒 Đặt mua thành công! Mã đơn #${res.data.data.order_id}`);
        } catch (err) {
            const msg = err.response?.data?.message || "Đặt hàng thất bại. Vui lòng thử lại.";
            setOrderError(msg);
        } finally {
            setSubmitting(false);
        }
    }, [modal]);

    //thuê
    const confirmRent = useCallback(async (payload, onSuccess) => {
        if (!modal?.product) return;
        setSubmitting(true);
        setOrderError(null);
        try {
            const res = await orderService.rentItem({
                product_id: modal.product.id,
                variant_id: payload.variant_id || undefined,
                quantity: payload.quantity,
                rent_start_date: payload.rent_start_date,
                rent_end_date: payload.rent_end_date,
                address_receive: payload.address_receive,
            });
            setModal(null);
            onSuccess?.(<><i className="bi bi-check-circle-fill text-success"></i>{" "}
                Đặt thuê thành công! Mã đơn #
                {res.data.data.order_id}
                {" — "}
                {res.data.data.rent_days} ngày
            </>
            );
        } catch (err) {
            const msg = err.response?.data?.message || "Đặt thuê thất bại. Vui lòng thử lại.";
            setOrderError(msg);
        } finally {
            setSubmitting(false);
        }
    }, [modal]);

    return {
        modal,
        submitting,
        orderError,
        openBuyModal,
        openRentModal,
        closeModal,
        confirmBuy,
        confirmRent,
    };
}