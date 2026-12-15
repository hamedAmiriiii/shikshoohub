"use client";
import { useState, useEffect } from 'react';
import { 
  Box, 
  Container, 
  Typography, 
  Button, 
  Table, 
  TableBody, 
  TableCell, 
  TableContainer, 
  TableHead, 
  TableRow, 
  Paper, 
  IconButton, 
  Dialog, 
  DialogTitle, 
  DialogContent, 
  DialogActions, 
  TextField, 
  CircularProgress,
  Chip,
  RadioGroup,
  FormControlLabel,
  Radio,
  Card,
  CardContent,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Pagination,
  useMediaQuery,
  useTheme
} from '@mui/material';
import { styled } from '@mui/material/styles';
import { tableCellClasses } from '@mui/material/TableCell';
import { apiRequestError } from '@/app/lib/apiRequestError/client';
import tokenCode from '@/app/coponent/tokenCode';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import VisibilityIcon from '@mui/icons-material/Visibility';
import FilterListIcon from '@mui/icons-material/FilterList';
import SmsIcon from '@mui/icons-material/Sms';
import RefreshIcon from '@mui/icons-material/Refresh';
import ReplayIcon from '@mui/icons-material/Replay';
import DatePicker from "react-multi-date-picker";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import "react-multi-date-picker/styles/layouts/mobile.css";
import BottomSheet from "@/app/coponent/BottomSheet";
import CloseIcon from '@mui/icons-material/Close';
import {
  canRefreshSmsDeliveryStatus,
  formatSmsDeliveryStatus,
  getSmsDeliveryStatusColor,
  SMS_DELIVERY_STATUS_LABELS,
} from "@/app/lib/shopSms";

const StyledTableCell = styled(TableCell)(({ theme }) => ({
  [`&.${tableCellClasses.head}`]: {
    backgroundColor: "var(--admin-surface-alt)",
    color: "var(--admin-text)",
    fontWeight: "600",
    fontSize: "12px",
    padding: "6px 8px",
    whiteSpace: "nowrap",
    lineHeight: 1.3,
  },
  [`&.${tableCellClasses.body}`]: {
    color: "var(--admin-text)",
    fontSize: 12,
    padding: "5px 8px",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
    lineHeight: 1.35,
  },
}));

const StyledTableRow = styled(TableRow)(({ theme }) => ({
  backgroundColor: "var(--admin-surface)",
  '&:nth-of-type(even)': {
    backgroundColor: "var(--admin-surface-alt)",
  },
  '&:hover': {
    backgroundColor: "var(--admin-menu-hover)",
  },
  '&:last-child td, &:last-child th': {
    border: 0,
  },
}));

interface ShopSmsLog {
  id: number;
  phone: string;
  name?: string | null;
  customer_name?: string | null;
  message: string;
  purchase_id?: string;
  credit_amount?: string;
  sms_type: string;
  batch_id?: string | null;
  reference_id?: string | null;
  delivery_status?: string | null;
  delivery_status_label?: string | null;
  provider_datetime?: string | null;
  status_checked_at?: string | null;
  created_at: string;
  updated_at: string;
}

function smsCustomerName(log: ShopSmsLog): string {
  return String(log.name || log.customer_name || "").trim();
}

const formatNumber = (num: number) => {
  return new Intl.NumberFormat('fa-IR').format(num);
};

const SMS_TYPE_LABELS: Record<string, string> = {
  purchase: "خرید",
  credit: "اعتبار",
  warning: "هشدار",
  customer_register: "ثبت مشتری",
  broadcast: "پیامک گروهی",
  campaign: "کمپین",
  installment_credit: "اعتبار اقساطی",
  installment_reminder: "یادآوری قسط",
  stock_notify: "اطلاع موجودی",
  category_stock_notify: "خبر دسته",
  category_stock_notify_link: "لینک خبر دسته",
  oil_welcome: "خوش‌آمد تعویض روغن",
  oil_reminder: "یادآوری تعویض روغن",
};

const SMS_TYPE_COLORS: Record<string, string> = {
  purchase: "var(--admin-accent)",
  credit: "var(--admin-online)",
  warning: "var(--admin-warning-strong)",
  customer_register: "#7c4dff",
  broadcast: "#5c6bc0",
  campaign: "#e91e63",
  installment_credit: "#00897b",
  installment_reminder: "#f57c00",
  stock_notify: "#0288d1",
  category_stock_notify: "#00897b",
  category_stock_notify_link: "#26a69a",
  oil_welcome: "#6d4c41",
  oil_reminder: "#8d6e63",
};

const getSmsTypeLabel = (type: string) => {
  const key = (type || "").toLowerCase();
  return SMS_TYPE_LABELS[key] || type;
};

const getSmsTypeColor = (type: string) => {
  const key = (type || "").toLowerCase();
  return SMS_TYPE_COLORS[key] || "#999";
};

function DeliveryStatusChip({ log }: { log: ShopSmsLog }) {
  return (
    <Chip
      label={formatSmsDeliveryStatus(log.delivery_status, log.delivery_status_label)}
      size="small"
      color={getSmsDeliveryStatusColor(log.delivery_status)}
      variant="outlined"
      sx={{ fontSize: "11px", height: 22, "& .MuiChip-label": { px: 0.75 } }}
    />
  );
}

export default function ShopSmsLogsPage() {
  const [logs, setLogs] = useState<ShopSmsLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshingAll, setRefreshingAll] = useState(false);
  const [resendingFailed, setResendingFailed] = useState(false);
  const [refreshingId, setRefreshingId] = useState<number | null>(null);
  const [openDetailDialog, setOpenDetailDialog] = useState(false);
  const [openFilterSheet, setOpenFilterSheet] = useState(false);
  const [selectedLog, setSelectedLog] = useState<ShopSmsLog | null>(null);
  
  // Filter states
  const [filterMode, setFilterMode] = useState<'today' | 'week' | 'month' | 'year' | 'range' | null>(null);
  const [dateRange, setDateRange] = useState<any>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [smsTypeFilter, setSmsTypeFilter] = useState<string>("");
  const [deliveryStatusFilter, setDeliveryStatusFilter] = useState<string>("");
  const [searchField, setSearchField] = useState<'phone' | 'name' | 'message' | 'purchase_id' | 'all'>('all');
  
  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  useEffect(() => {
    fetchLogs();
  }, [filterMode, dateRange, searchQuery, smsTypeFilter, deliveryStatusFilter, currentPage, perPage]);

  const buildUrl = () => {
    let url = "/api/shop-sms-logs";
    const params: string[] = [];

    // Add pagination
    params.push(`per_page=${perPage}`);
    params.push(`page=${currentPage}`);

    // Add time filter
    if (filterMode === 'range' && dateRange.length === 2) {
      const from_date = {
        year: dateRange[0].year,
        month: dateRange[0].month.number,
        day: dateRange[0].day,
      };
      const to_date = {
        year: dateRange[1].year,
        month: dateRange[1].month.number,
        day: dateRange[1].day,
      };
      const fromDateStr = encodeURIComponent(JSON.stringify(from_date));
      const toDateStr = encodeURIComponent(JSON.stringify(to_date));
      params.push(`filter=range&from_date=${fromDateStr}&to_date=${toDateStr}`);
    } else if (filterMode === 'today') {
      params.push("filter=today");
    } else if (filterMode === 'week') {
      params.push("filter=week");
    } else if (filterMode === 'month') {
      params.push("filter=month");
    } else if (filterMode === 'year') {
      params.push("filter=year");
    }

    // Add SMS type filter
    if (smsTypeFilter) {
      params.push(`sms_type=${smsTypeFilter}`);
    }

    if (deliveryStatusFilter) {
      params.push(`delivery_status=${encodeURIComponent(deliveryStatusFilter)}`);
    }

    // Add search filter
    if (searchQuery.trim()) {
      if (searchField === 'all') {
        // Simple search - just the query string
        params.push(`searchFilterModel=${encodeURIComponent(JSON.stringify(searchQuery))}`);
      } else {
        const searchFilter: any = {};
        searchFilter[searchField] = searchQuery;
        params.push(`searchFilterModel=${encodeURIComponent(JSON.stringify(searchFilter))}`);
      }
    }

    if (params.length > 0) {
      url += `?${params.join('&')}`;
    }

    return url;
  };

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const url = buildUrl();
      const token = tokenCode();
      const res = await apiRequestError("Get", {}, {}, url, true, true, token);
      
      if (res.hasError) {
        console.error("Error fetching SMS logs:", res.errorText);
        toast.error("خطا در دریافت لیست پیامک‌ها");
        setLogs([]);
      } else {
        // Handle paginated response
        if (res.data && Array.isArray(res.data)) {
          setLogs(res.data);
          setTotalPages(res.last_page || 1);
          setTotal(res.total || 0);
          setCurrentPage(res.current_page || 1);
        } else if (Array.isArray(res)) {
          setLogs(res);
        } else {
          setLogs([]);
        }
      }
    } catch (error) {
      console.error("Error fetching SMS logs:", error);
      toast.error("خطا در دریافت لیست پیامک‌ها");
      setLogs([]);
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetail = async (logId: number) => {
    try {
      const token = tokenCode();
      const res = await apiRequestError("Get", {}, {}, `/api/shop-sms-logs/${logId}`, true, true, token);
      
      if (res.hasError) {
        toast.error("خطا در دریافت جزئیات پیامک");
      } else {
        setSelectedLog(res);
        setOpenDetailDialog(true);
      }
    } catch (error) {
      console.error("Error fetching SMS log detail:", error);
      toast.error("خطا در دریافت جزئیات پیامک");
    }
  };

  const applyUpdatedLog = (updated: ShopSmsLog) => {
    setLogs((prev) => prev.map((item) => (item.id === updated.id ? { ...item, ...updated } : item)));
    setSelectedLog((prev) => (prev && prev.id === updated.id ? { ...prev, ...updated } : prev));
  };

  const handleRefreshStatus = async (log: ShopSmsLog) => {
    if (!canRefreshSmsDeliveryStatus(log)) {
      toast.info("وضعیت این پیامک قابل به‌روزرسانی نیست");
      return;
    }
    try {
      setRefreshingId(log.id);
      const token = tokenCode();
      const res = await apiRequestError(
        "Post",
        {},
        {},
        `/api/shop-sms-logs/${log.id}/refresh-status`,
        true,
        true,
        token,
      );
      if (res.hasError) {
        toast.error(res.message || res.errorText || "خطا در به‌روزرسانی وضعیت");
        return;
      }
      const updated = (res.data || res) as ShopSmsLog;
      if (updated && updated.id) {
        applyUpdatedLog(updated);
      }
      toast.success(res.message || "وضعیت به‌روزرسانی شد");
    } catch (error) {
      console.error("Error refreshing SMS status:", error);
      toast.error("خطا در به‌روزرسانی وضعیت");
    } finally {
      setRefreshingId(null);
    }
  };

  const handleRefreshPending = async () => {
    try {
      setRefreshingAll(true);
      const token = tokenCode();
      const res = await apiRequestError(
        "Post",
        {},
        {},
        `/api/shop-sms-logs/refresh-pending`,
        true,
        true,
        token,
      );
      if (res.hasError) {
        toast.error(res.message || res.errorText || "خطا در به‌روزرسانی وضعیت‌ها");
        return;
      }
      toast.success(res.message || "وضعیت پیامک‌ها بررسی شد");
      await fetchLogs();
    } catch (error) {
      console.error("Error refreshing pending SMS statuses:", error);
      toast.error("خطا در به‌روزرسانی وضعیت‌ها");
    } finally {
      setRefreshingAll(false);
    }
  };

  const failedLogsOnPage = logs.filter((log) => log.delivery_status === "SEND_FAILED");

  const handleResendFailedOnPage = async () => {
    if (failedLogsOnPage.length === 0) {
      toast.info("در این صفحه پیامک ناموفقی نیست");
      return;
    }
    try {
      setResendingFailed(true);
      const token = tokenCode();
      const res = await apiRequestError(
        "Post",
        {},
        { ids: failedLogsOnPage.map((log) => log.id) },
        `/api/shop-sms-logs/resend-failed`,
        true,
        true,
        token,
      );
      if (res.hasError) {
        toast.error(res.message || res.errorText || "خطا در ارسال مجدد");
        return;
      }
      const resent = Number(res.resent || 0);
      if (resent > 0) {
        toast.success(res.message || `${formatNumber(resent)} پیامک ارسال شد`);
      } else {
        toast.error(res.message || "ارسال مجدد ناموفق بود");
      }
      if (Array.isArray(res.data)) {
        (res.data as ShopSmsLog[]).forEach((updated) => {
          if (updated?.id) applyUpdatedLog(updated);
        });
      }
      await fetchLogs();
    } catch (error) {
      console.error("Error resending failed SMS:", error);
      toast.error("خطا در ارسال مجدد");
    } finally {
      setResendingFailed(false);
    }
  };

  const handleClearFilters = () => {
    setFilterMode(null);
    setDateRange([]);
    setSearchQuery("");
    setSmsTypeFilter("");
    setDeliveryStatusFilter("");
    setSearchField('all');
    setCurrentPage(1);
  };

  const handlePageChange = (event: React.ChangeEvent<unknown>, value: number) => {
    setCurrentPage(value);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <Box sx={{ 
      minHeight: '100vh', 
      background: "var(--admin-bg-gradient)",
      paddingTop: { xs: '12px', md: '24px' },
      paddingBottom: { xs: '100px', md: '40px' },
      direction: 'rtl'
    }}>
      <Container maxWidth={false} sx={{ paddingX: { xs: "12px", md: "16px" } }}>
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', gap: '12px', flexWrap: 'wrap' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <SmsIcon sx={{ color: 'var(--admin-accent)', fontSize: '32px' }} />
          </Box>
          <Box sx={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <Button
              variant="outlined"
              startIcon={resendingFailed ? <CircularProgress size={16} /> : <ReplayIcon />}
              onClick={handleResendFailedOnPage}
              disabled={resendingFailed || loading || failedLogsOnPage.length === 0}
              sx={{
                borderColor: failedLogsOnPage.length > 0 ? 'var(--admin-warning-strong)' : 'var(--admin-border)',
                color: failedLogsOnPage.length > 0 ? 'var(--admin-warning-strong)' : 'var(--admin-text-secondary)',
                '&:hover': {
                  borderColor: 'var(--admin-warning-strong)',
                  backgroundColor: 'var(--admin-menu-hover)',
                },
              }}
            >
              ارسال مجدد{failedLogsOnPage.length > 0 ? ` (${formatNumber(failedLogsOnPage.length)})` : ''}
            </Button>
            <Button
              variant="outlined"
              startIcon={refreshingAll ? <CircularProgress size={16} /> : <RefreshIcon />}
              onClick={handleRefreshPending}
              disabled={refreshingAll || loading}
              sx={{
                borderColor: 'var(--admin-border)',
                color: 'var(--admin-text)',
                '&:hover': { borderColor: 'var(--admin-accent)', backgroundColor: 'var(--admin-menu-hover)' },
              }}
            >
              به‌روزرسانی وضعیت‌ها
            </Button>
            <Button
              variant="contained"
              startIcon={<FilterListIcon />}
              onClick={() => setOpenFilterSheet(true)}
              sx={{
                backgroundColor: 'var(--admin-accent)',
                color: 'var(--admin-text)',
                '&:hover': { backgroundColor: 'var(--admin-accent-hover)' }
              }}
            >
              فیلتر
            </Button>
          </Box>
        </Box>

        {/* Summary */}
        {/* {!loading && (
          <Box sx={{ marginBottom: '24px', display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
            <Card sx={{ backgroundColor: 'var(--admin-surface)', border: '1px solid rgba(55, 84, 165, 0.3)' }}>
              <CardContent>
                <Typography sx={{ color: 'var(--admin-text-secondary)', fontSize: '14px' }}>تعداد کل</Typography>
                <Typography sx={{ color: 'var(--admin-text)', fontSize: '24px', fontWeight: '600' }}>
                  {formatNumber(total)}
                </Typography>
              </CardContent>
            </Card>
          </Box>
        )} */}

        {/* Loading */}
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', padding: '40px' }}>
            <CircularProgress />
          </Box>
        ) : logs.length === 0 ? (
          <Box sx={{ textAlign: 'center', padding: '40px' }}>
            <Typography sx={{ color: 'var(--admin-text-secondary)', fontSize: '18px' }}>
              پیامکی یافت نشد
            </Typography>
          </Box>
        ) : isMobile ? (
          // Mobile Card View
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {logs.map((log) => (
              <Card 
                key={log.id} 
                sx={{ 
                  backgroundColor: 'var(--admin-surface)', 
                  border: '1px solid rgba(55, 84, 165, 0.3)',
                  borderRadius: '12px'
                }}
              >
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                    <Box>
                      <Typography sx={{ color: 'var(--admin-text)', fontSize: '16px', fontWeight: '600', marginBottom: '8px' }}>
                        {smsCustomerName(log) || log.phone}
                      </Typography>
                      {smsCustomerName(log) ? (
                        <Typography sx={{ color: 'var(--admin-text-secondary)', fontSize: '13px', marginBottom: '8px' }}>
                          {log.phone}
                        </Typography>
                      ) : null}
                      <Chip 
                        label={getSmsTypeLabel(log.sms_type)} 
                        size="small"
                        sx={{ 
                          backgroundColor: getSmsTypeColor(log.sms_type),
                          color: 'var(--admin-text)',
                          fontSize: '12px'
                        }}
                      />
                      <Box sx={{ marginTop: '8px' }}>
                        <DeliveryStatusChip log={log} />
                      </Box>
                    </Box>
                    <Box sx={{ display: 'flex', gap: '4px' }}>
                      {canRefreshSmsDeliveryStatus(log) && (
                        <IconButton
                          onClick={() => handleRefreshStatus(log)}
                          disabled={refreshingId === log.id}
                          sx={{ color: 'var(--admin-accent)' }}
                        >
                          {refreshingId === log.id ? <CircularProgress size={18} /> : <RefreshIcon />}
                        </IconButton>
                      )}
                      <IconButton 
                        onClick={() => handleViewDetail(log.id)}
                        sx={{ color: 'var(--admin-accent)' }}
                      >
                        <VisibilityIcon />
                      </IconButton>
                    </Box>
                  </Box>
                  <Typography 
                    sx={{ 
                      color: '#ccc', 
                      fontSize: '14px', 
                      marginBottom: '12px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical'
                    }}
                  >
                    {log.message}
                  </Typography>
                  <Typography sx={{ color: 'var(--admin-text-secondary)', fontSize: '12px' }}>
                    {log.created_at}
                  </Typography>
                  {log.purchase_id && (
                    <Typography sx={{ color: 'var(--admin-text-secondary)', fontSize: '12px', marginTop: '4px' }}>
                      شناسه خرید: {log.purchase_id}
                    </Typography>
                  )}
                  {log.credit_amount && (
                    <Typography sx={{ color: 'var(--admin-accent)', fontSize: '14px', marginTop: '4px', fontWeight: '600' }}>
                      مبلغ اعتبار: {formatNumber(parseFloat(log.credit_amount))} تومان
                    </Typography>
                  )}
                </CardContent>
              </Card>
            ))}
          </Box>
        ) : (
          // Desktop Table View
          <>
            <TableContainer 
              component={Paper} 
              sx={{ 
                backgroundColor: "var(--admin-surface)",
                borderRadius: "8px",
                border: "1px solid rgba(55, 84, 165, 0.3)",
                overflowX: "hidden",
                width: "100%",
              }}
            >
              <Table
                aria-label="SMS logs table"
                sx={{
                  tableLayout: "fixed",
                  width: "100%",
                  minWidth: 0,
                }}
              >
                <TableHead>
                  <TableRow>
                    <StyledTableCell align="right" sx={{ width: "11%" }}>نام</StyledTableCell>
                    <StyledTableCell align="right" sx={{ width: "12%" }}>شماره</StyledTableCell>
                    <StyledTableCell align="right" sx={{ width: "9%" }}>نوع</StyledTableCell>
                    <StyledTableCell align="right" sx={{ width: "10%" }}>وضعیت</StyledTableCell>
                    <StyledTableCell align="right" sx={{ width: "24%" }}>پیام</StyledTableCell>
                    <StyledTableCell align="right" sx={{ width: "8%" }}>خرید</StyledTableCell>
                    <StyledTableCell align="right" sx={{ width: "10%" }}>اعتبار</StyledTableCell>
                    <StyledTableCell align="right" sx={{ width: "10%" }}>تاریخ</StyledTableCell>
                    <StyledTableCell align="center" sx={{ width: "6%" }}>عملیات</StyledTableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {logs.map((log) => (
                    <StyledTableRow key={log.id}>
                      <StyledTableCell title={smsCustomerName(log) || undefined}>
                        {smsCustomerName(log) || "—"}
                      </StyledTableCell>
                      <StyledTableCell sx={{ direction: "ltr" }}>{log.phone}</StyledTableCell>
                      <StyledTableCell>
                        <Chip 
                          label={getSmsTypeLabel(log.sms_type)} 
                          size="small"
                          sx={{ 
                            backgroundColor: getSmsTypeColor(log.sms_type),
                            color: "var(--admin-text)",
                            fontSize: "11px",
                            height: 22,
                            "& .MuiChip-label": { px: 0.75 },
                          }}
                        />
                      </StyledTableCell>
                      <StyledTableCell>
                        <DeliveryStatusChip log={log} />
                      </StyledTableCell>
                      <StyledTableCell title={log.message}>
                        {log.message}
                      </StyledTableCell>
                      <StyledTableCell>{log.purchase_id || "—"}</StyledTableCell>
                      <StyledTableCell>
                        {log.credit_amount ? formatNumber(parseFloat(log.credit_amount)) : "—"}
                      </StyledTableCell>
                      <StyledTableCell title={log.created_at}>{log.created_at}</StyledTableCell>
                      <StyledTableCell align="center" sx={{ whiteSpace: "nowrap", overflow: "visible" }}>
                        {canRefreshSmsDeliveryStatus(log) && (
                          <IconButton
                            onClick={() => handleRefreshStatus(log)}
                            disabled={refreshingId === log.id}
                            size="small"
                            sx={{ color: "var(--admin-accent)", p: 0.35 }}
                            title="به‌روزرسانی وضعیت"
                          >
                            {refreshingId === log.id ? <CircularProgress size={14} /> : <RefreshIcon sx={{ fontSize: 16 }} />}
                          </IconButton>
                        )}
                        <IconButton 
                          onClick={() => handleViewDetail(log.id)}
                          size="small"
                          sx={{ color: "var(--admin-accent)", p: 0.35 }}
                        >
                          <VisibilityIcon sx={{ fontSize: 16 }} />
                        </IconButton>
                      </StyledTableCell>
                    </StyledTableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            
            {/* Pagination */}
            {totalPages > 1 && (
              <Box sx={{ display: 'flex', justifyContent: 'center', marginTop: '24px' }}>
                <Pagination 
                  count={totalPages} 
                  page={currentPage} 
                  onChange={handlePageChange}
                  color="primary"
                  size="large"
                  sx={{
                    '& .MuiPaginationItem-root': {
                      color: 'var(--admin-text)',
                    },
                    '& .Mui-selected': {
                      backgroundColor: 'var(--admin-accent)',
                      color: 'var(--admin-text)',
                    },
                  }}
                />
              </Box>
            )}
          </>
        )}

        {/* Detail Dialog */}
        <Dialog
          open={openDetailDialog}
          onClose={() => setOpenDetailDialog(false)}
          maxWidth="md"
          fullWidth
          PaperProps={{
            sx: {
              backgroundColor: "var(--admin-surface)",
              borderRadius: "20px",
              border: "1px solid var(--admin-border)",
            }
          }}
        >
          <DialogTitle sx={{ 
            color: "var(--admin-text)", 
            display: "flex", 
            justifyContent: "space-between", 
            alignItems: "center",
            borderBottom: "1px solid var(--admin-border)",
            paddingBottom: "16px"
          }}>
            <Typography sx={{ fontSize: "18px", fontWeight: "600" }}>
              جزئیات پیامک
            </Typography>
            <IconButton 
              onClick={() => setOpenDetailDialog(false)}
              sx={{ color: "var(--admin-text)" }}
            >
              <CloseIcon />
            </IconButton>
          </DialogTitle>
          <DialogContent sx={{ paddingTop: "24px" }}>
            {selectedLog && (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <Box>
                  <Typography sx={{ color: 'var(--admin-text-secondary)', fontSize: '14px', marginBottom: '4px' }}>نام مشتری</Typography>
                  <Typography sx={{ color: 'var(--admin-text)', fontSize: '16px' }}>{smsCustomerName(selectedLog) || '—'}</Typography>
                </Box>
                <Box>
                  <Typography sx={{ color: 'var(--admin-text-secondary)', fontSize: '14px', marginBottom: '4px' }}>شماره تلفن</Typography>
                  <Typography sx={{ color: 'var(--admin-text)', fontSize: '16px' }}>{selectedLog.phone}</Typography>
                </Box>
                <Box>
                  <Typography sx={{ color: 'var(--admin-text-secondary)', fontSize: '14px', marginBottom: '4px' }}>نوع پیامک</Typography>
                  <Chip 
                    label={getSmsTypeLabel(selectedLog.sms_type)} 
                    size="small"
                    sx={{ 
                      backgroundColor: getSmsTypeColor(selectedLog.sms_type),
                      color: 'var(--admin-text)',
                      fontSize: '12px'
                    }}
                  />
                </Box>
                <Box>
                  <Typography sx={{ color: 'var(--admin-text-secondary)', fontSize: '14px', marginBottom: '4px' }}>وضعیت تحویل</Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <DeliveryStatusChip log={selectedLog} />
                    {canRefreshSmsDeliveryStatus(selectedLog) && (
                      <Button
                        size="small"
                        startIcon={refreshingId === selectedLog.id ? <CircularProgress size={14} /> : <RefreshIcon />}
                        onClick={() => handleRefreshStatus(selectedLog)}
                        disabled={refreshingId === selectedLog.id}
                        sx={{ color: 'var(--admin-accent)' }}
                      >
                        استعلام مجدد
                      </Button>
                    )}
                  </Box>
                </Box>
                {selectedLog.reference_id && (
                  <Box>
                    <Typography sx={{ color: 'var(--admin-text-secondary)', fontSize: '14px', marginBottom: '4px' }}>شناسه پیامک</Typography>
                    <Typography sx={{ color: 'var(--admin-text)', fontSize: '16px' }} dir="ltr">{selectedLog.reference_id}</Typography>
                  </Box>
                )}
                {selectedLog.batch_id && (
                  <Box>
                    <Typography sx={{ color: 'var(--admin-text-secondary)', fontSize: '14px', marginBottom: '4px' }}>شناسه دسته</Typography>
                    <Typography sx={{ color: 'var(--admin-text)', fontSize: '16px' }} dir="ltr">{selectedLog.batch_id}</Typography>
                  </Box>
                )}
                {selectedLog.status_checked_at && (
                  <Box>
                    <Typography sx={{ color: 'var(--admin-text-secondary)', fontSize: '14px', marginBottom: '4px' }}>آخرین بررسی وضعیت</Typography>
                    <Typography sx={{ color: 'var(--admin-text)', fontSize: '16px' }}>{selectedLog.status_checked_at}</Typography>
                  </Box>
                )}
                <Box>
                  <Typography sx={{ color: 'var(--admin-text-secondary)', fontSize: '14px', marginBottom: '4px' }}>پیام</Typography>
                  <Typography sx={{ color: 'var(--admin-text)', fontSize: '16px', whiteSpace: 'pre-wrap' }}>
                    {selectedLog.message}
                  </Typography>
                </Box>
                {selectedLog.purchase_id && (
                  <Box>
                    <Typography sx={{ color: 'var(--admin-text-secondary)', fontSize: '14px', marginBottom: '4px' }}>شناسه خرید</Typography>
                    <Typography sx={{ color: 'var(--admin-text)', fontSize: '16px' }}>{selectedLog.purchase_id}</Typography>
                  </Box>
                )}
                {selectedLog.credit_amount && (
                  <Box>
                    <Typography sx={{ color: 'var(--admin-text-secondary)', fontSize: '14px', marginBottom: '4px' }}>مبلغ اعتبار</Typography>
                    <Typography sx={{ color: 'var(--admin-accent)', fontSize: '18px', fontWeight: '600' }}>
                      {formatNumber(parseFloat(selectedLog.credit_amount))} تومان
                    </Typography>
                  </Box>
                )}
                <Box>
                  <Typography sx={{ color: 'var(--admin-text-secondary)', fontSize: '14px', marginBottom: '4px' }}>تاریخ ایجاد</Typography>
                  <Typography sx={{ color: 'var(--admin-text)', fontSize: '16px' }}>{selectedLog.created_at}</Typography>
                </Box>
                <Box>
                  <Typography sx={{ color: 'var(--admin-text-secondary)', fontSize: '14px', marginBottom: '4px' }}>تاریخ به‌روزرسانی</Typography>
                  <Typography sx={{ color: 'var(--admin-text)', fontSize: '16px' }}>{selectedLog.updated_at}</Typography>
                </Box>
              </Box>
            )}
          </DialogContent>
          <DialogActions sx={{ padding: '16px 24px', borderTop: '1px solid var(--admin-border)' }}>
            <Button 
              onClick={() => setOpenDetailDialog(false)}
              sx={{ color: 'var(--admin-text)' }}
            >
              بستن
            </Button>
          </DialogActions>
        </Dialog>

        {/* Filter Bottom Sheet */}
        <BottomSheet
          open={openFilterSheet}
          onClose={() => setOpenFilterSheet(false)}
          title="فیلتر پیامک‌ها"
        >
          <Box sx={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Search */}
            <Box>
              <Typography sx={{ color: 'var(--admin-text)', marginBottom: '8px', fontSize: '14px' }}>
                جستجو
              </Typography>
              <TextField
                fullWidth
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="جستجو..."
                sx={{
                  backgroundColor: 'var(--admin-surface-alt)',
                  borderRadius: '8px',
                  '& .MuiOutlinedInput-root': {
                    color: 'var(--admin-text)',
                    '& fieldset': {
                      borderColor: 'var(--admin-border)',
                    },
                    '&:hover fieldset': {
                      borderColor: 'var(--admin-accent)',
                    },
                    '&.Mui-focused fieldset': {
                      borderColor: 'var(--admin-accent)',
                    },
                  },
                }}
              />
              {/* <FormControl fullWidth sx={{ marginTop: '12px' }}>
                <InputLabel sx={{ color: 'var(--admin-text-secondary)' }}>فیلد جستجو</InputLabel>
                <Select
                  value={searchField}
                  onChange={(e) => setSearchField(e.target.value as any)}
                  sx={{
                    color: 'var(--admin-text)',
                    '& .MuiOutlinedInput-notchedOutline': {
                      borderColor: 'var(--admin-border)',
                    },
                    '&:hover .MuiOutlinedInput-notchedOutline': {
                      borderColor: 'var(--admin-accent)',
                    },
                    '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                      borderColor: 'var(--admin-accent)',
                    },
                  }}
                >
                  <MenuItem value="all">همه فیلدها</MenuItem>
                  <MenuItem value="phone">شماره تلفن</MenuItem>
                  <MenuItem value="message">پیام</MenuItem>
                  <MenuItem value="purchase_id">شناسه خرید</MenuItem>
                </Select>
              </FormControl> */}
            </Box>

            {/* SMS Type Filter */}
            {/* <Box>
              <Typography sx={{ color: 'var(--admin-text)', marginBottom: '8px', fontSize: '14px' }}>
                نوع پیامک
              </Typography>
              <FormControl fullWidth>
                <InputLabel sx={{ color: 'var(--admin-text-secondary)' }}>نوع</InputLabel>
                <Select
                  value={smsTypeFilter}
                  onChange={(e) => setSmsTypeFilter(e.target.value)}
                  sx={{
                    color: 'var(--admin-text)',
                    '& .MuiOutlinedInput-notchedOutline': {
                      borderColor: 'var(--admin-border)',
                    },
                    '&:hover .MuiOutlinedInput-notchedOutline': {
                      borderColor: 'var(--admin-accent)',
                    },
                    '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                      borderColor: 'var(--admin-accent)',
                    },
                  }}
                >
                  <MenuItem value="">همه</MenuItem>
                  <MenuItem value="purchase">خرید</MenuItem>
                  <MenuItem value="credit">اعتبار</MenuItem>
                  <MenuItem value="warning">هشدار</MenuItem>
                  <MenuItem value="customer_register">ثبت مشتری</MenuItem>
                  <MenuItem value="broadcast">پیامک گروهی</MenuItem>
                  <MenuItem value="campaign">کمپین</MenuItem>
                  <MenuItem value="installment_credit">اعتبار اقساطی</MenuItem>
                  <MenuItem value="installment_reminder">یادآوری قسط</MenuItem>
                  <MenuItem value="stock_notify">اطلاع موجودی</MenuItem>
                  <MenuItem value="category_stock_notify">خبر دسته</MenuItem>
                  <MenuItem value="category_stock_notify_link">لینک خبر دسته</MenuItem>
                </Select>
              </FormControl>
            </Box> */}

            <Box>
              <Typography sx={{ color: 'var(--admin-text)', marginBottom: '8px', fontSize: '14px' }}>
                وضعیت تحویل
              </Typography>
              <FormControl fullWidth>
                <InputLabel sx={{ color: 'var(--admin-text-secondary)' }}>وضعیت</InputLabel>
                <Select
                  value={deliveryStatusFilter}
                  label="وضعیت"
                  onChange={(e) => {
                    setDeliveryStatusFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  sx={{
                    color: 'var(--admin-text)',
                    '& .MuiOutlinedInput-notchedOutline': {
                      borderColor: 'var(--admin-border)',
                    },
                    '&:hover .MuiOutlinedInput-notchedOutline': {
                      borderColor: 'var(--admin-accent)',
                    },
                    '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                      borderColor: 'var(--admin-accent)',
                    },
                  }}
                >
                  <MenuItem value="">همه</MenuItem>
                  {Object.entries(SMS_DELIVERY_STATUS_LABELS).map(([value, label]) => (
                    <MenuItem key={value} value={value}>{label}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>

            {/* Date Filter */}
            <Box>
              <Typography sx={{ color: 'var(--admin-text)', marginBottom: '8px', fontSize: '14px' }}>
                فیلتر تاریخ
              </Typography>
              <RadioGroup
                value={filterMode || ''}
                onChange={(e) => setFilterMode(e.target.value as any || null)}
              >
                <FormControlLabel 
                  value="today" 
                  control={<Radio sx={{ color: 'var(--admin-accent)', '&.Mui-checked': { color: 'var(--admin-accent)' } }} />} 
                  label={<Typography sx={{ color: 'var(--admin-text)' }}>امروز</Typography>} 
                />
                <FormControlLabel 
                  value="week" 
                  control={<Radio sx={{ color: 'var(--admin-accent)', '&.Mui-checked': { color: 'var(--admin-accent)' } }} />} 
                  label={<Typography sx={{ color: 'var(--admin-text)' }}>هفته جاری</Typography>} 
                />
                <FormControlLabel 
                  value="month" 
                  control={<Radio sx={{ color: 'var(--admin-accent)', '&.Mui-checked': { color: 'var(--admin-accent)' } }} />} 
                  label={<Typography sx={{ color: 'var(--admin-text)' }}>ماه جاری</Typography>} 
                />
                <FormControlLabel 
                  value="year" 
                  control={<Radio sx={{ color: 'var(--admin-accent)', '&.Mui-checked': { color: 'var(--admin-accent)' } }} />} 
                  label={<Typography sx={{ color: 'var(--admin-text)' }}>سال جاری</Typography>} 
                />
                <FormControlLabel 
                  value="range" 
                  control={<Radio sx={{ color: 'var(--admin-accent)', '&.Mui-checked': { color: 'var(--admin-accent)' } }} />} 
                  label={<Typography sx={{ color: 'var(--admin-text)' }}>بازه تاریخ</Typography>} 
                />
              </RadioGroup>
              {filterMode === 'range' && (
                <Box sx={{ marginTop: '12px' }}>
                  <DatePicker
                    value={dateRange}
                    onChange={setDateRange}
                    range
                    calendar={persian}
                    locale={persian_fa}
                    calendarPosition="bottom-right"
                    style={{
                      width: '100%',
                      backgroundColor: 'var(--admin-surface-alt)',
                      borderRadius: '8px',
                      padding: '8px',
                    }}
                  />
                </Box>
              )}
            </Box>

            {/* Action Buttons */}
            <Box sx={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
              <Button
                onClick={handleClearFilters}
                variant="outlined"
                fullWidth
                sx={{
                  borderColor: 'var(--admin-border)',
                  color: 'var(--admin-text)',
                  '&:hover': {
                    borderColor: 'var(--admin-accent)',
                  },
                }}
              >
                پاک کردن فیلترها
              </Button>
              <Button
                onClick={() => {
                  setOpenFilterSheet(false);
                  setCurrentPage(1);
                }}
                variant="contained"
                fullWidth
                sx={{
                  backgroundColor: 'var(--admin-accent)',
                  color: 'var(--admin-text)',
                  '&:hover': { backgroundColor: 'var(--admin-accent-hover)' }
                }}
              >
                اعمال فیلتر
              </Button>
            </Box>
          </Box>
        </BottomSheet>

        <ToastContainer autoClose={3000} position="bottom-right" />
      </Container>
    </Box>
  );
}

