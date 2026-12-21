"use client";

import { QueryClient } from "@tanstack/react-query";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // رفرش سراسری با فوکوس تب نه؛ صفحات حساس (مثل لیست فروش) خودشان روی mount می‌گیرند
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      retry: 1,
    },
  },
});

export default queryClient;
