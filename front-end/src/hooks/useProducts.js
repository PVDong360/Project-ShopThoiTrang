import { useEffect, useState, useCallback, useRef } from "react";
import productService from "../services/productService";

export default function useProducts() {
    //  Categories 
    const [categories,    setCategories]    = useState([]);
    const [subcategories, setSubcategories] = useState([]);

    //  Products 
    const [products,   setProducts]   = useState([]);
    const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
    const [loading,    setLoading]    = useState(false);
    const [error,      setError]      = useState(null);

    //  Filter state 
    const [filters, setFilters] = useState({
    category_id: 1,
    subcategory_id: null,
    is_rentable: null,
    min_price: 0,
    max_price: null,
    search: "",
    sort: "newest",
    page: 1,
    limit: 6,
});

    // Debounce search
    const searchTimer = useRef(null);

    //  Fetch categories khi mount 
    useEffect(() => {
        productService.getCategories()
            .then(res => {
                const data = res.data.data || [];
                setCategories(data.filter(c => c.category_name === "Trang phục"));
            })
            .catch(() => {});
        productService.getSubcategories()
            .then(res => {
                const data = res.data.data || [];
                setSubcategories(data.filter(x => x.category_id === 1));
            })
            .catch(() => {});
    }, []);

    //  Fetch products mỗi khi filter thay đổi 
    const fetchProducts = useCallback(async (f) => {
        setLoading(true);
        setError(null);
        try {
            // Loại bỏ key null/empty khỏi params
            const params = {};
            Object.entries(f).forEach(([k, v]) => {
                if (v !== null && v !== "" && v !== undefined) params[k] = v;
            });

            const res = await productService.getProducts(params);
            setProducts(res.data.data || []);
            setPagination(res.data.pagination || { total: 0, page: 1, totalPages: 1 });
        } catch (err) {
            setError("Không thể tải sản phẩm. Vui lòng thử lại.");
            setProducts([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchProducts(filters);
    }, [filters, fetchProducts]);

    //  Helpers để update filter 
    const updateFilter = useCallback((key, value) => {
        setFilters(prev => ({ ...prev, [key]: value, page: 1 }));
    }, []);

    const updateSearch = useCallback((value) => {
        clearTimeout(searchTimer.current);
        searchTimer.current = setTimeout(() => {
            setFilters(prev => ({ ...prev, search: value, page: 1 }));
        }, 400); // debounce 400ms
    }, []);

    const setPage = useCallback((p) => {
        setFilters(prev => ({ ...prev, page: p }));
    }, []);

    const resetFilters = useCallback(() => {
        setFilters({
        category_id: 1,
        subcategory_id: null,
        is_rentable: null,
        min_price: 0,
        max_price: null,
        search: "",
        sort: "newest",
        page: 1,
        limit: 6,
        });
    }, []);

    return {
        categories,
        subcategories,
        products,
        pagination,
        loading,
        error,
        filters,
        updateFilter,
        updateSearch,
        setPage,
        resetFilters,
        refetch: () => fetchProducts(filters),
    };
}