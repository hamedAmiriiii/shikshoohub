"use client";
import { useState, useEffect } from "react";
import {
  Box,
  Container,
  Grid,
  Card,
  CardContent,
  CardMedia,
  Typography,
  CircularProgress,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Avatar,
  Button,
} from "@mui/material";
import { styled } from "@mui/material/styles";
import { tableCellClasses } from "@mui/material/TableCell";
import { apiRequestError } from "@/app/lib/apiRequestError/client";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import PrintIcon from "@mui/icons-material/Print";
import tokenCode from "@/app/coponent/tokenCode";

interface BestSellingProduct {
  id: number;
  name: string;
  image?: string;
  sale_price: number;
  purchase_price: number;
  total_sold: number;
  quantity?: number;
}

const formatNumber = (num: number) => {
  return new Intl.NumberFormat("fa-IR").format(num);
};

const escapePrintHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const StyledTableCell = styled(TableCell)(() => ({
  [`&.${tableCellClasses.head}`]: {
    backgroundColor: "var(--admin-surface-alt)",
    color: "var(--admin-text)",
    fontWeight: "600",
    fontSize: 12,
    padding: "6px 8px",
    lineHeight: 1.3,
    whiteSpace: "nowrap",
    borderBottom: "1px solid rgba(55, 84, 165, 0.25)",
  },
  [`&.${tableCellClasses.body}`]: {
    color: "var(--admin-text)",
    fontSize: 12,
    padding: "5px 8px",
    lineHeight: 1.3,
    verticalAlign: "middle",
    borderBottom: "1px solid rgba(55, 84, 165, 0.12)",
  },
}));

const StyledTableRow = styled(TableRow)(() => ({
  backgroundColor: "var(--admin-surface)",
  "&:nth-of-type(even)": {
    backgroundColor: "var(--admin-surface-alt)",
  },
  "&:hover": {
    backgroundColor: "var(--admin-menu-hover)",
  },
  "&:last-child td, &:last-child th": {
    border: 0,
  },
}));

function printBestSelling(products: BestSellingProduct[]) {
  const rows = products
    .map(
      (product, index) => `<tr>
        <td>${escapePrintHtml(formatNumber(index + 1))}</td>
        <td style="text-align:right">${escapePrintHtml(product.name || "")}</td>
        <td>${escapePrintHtml(formatNumber(product.total_sold || 0))}</td>
        <td>${escapePrintHtml(formatNumber(product.sale_price || 0))}</td>
        <td>${
          product.quantity !== undefined
            ? escapePrintHtml(formatNumber(product.quantity))
            : "—"
        }</td>
      </tr>`,
    )
    .join("");

  const html = `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>محصولات پرفروش</title>
  <style>
    @page { size: A4 portrait; margin: 10mm; }
    body { font-family: Tahoma, Arial, sans-serif; color: #111; padding: 8px; }
    h1 { font-size: 15px; margin: 0 0 4px; }
    .meta { font-size: 11px; color: #555; margin-bottom: 10px; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; table-layout: fixed; }
    th, td { border: 1px solid #bbb; padding: 5px 6px; text-align: center; }
    th { background: #f0f2f5; font-weight: 700; }
    td:nth-child(2) { text-align: right; }
    col.rank { width: 8%; }
    col.name { width: 44%; }
    col.sold { width: 16%; }
    col.price { width: 18%; }
    col.stock { width: 14%; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <h1>محصولات پرفروش</h1>
  <div class="meta">${escapePrintHtml(formatNumber(products.length))} محصول · مبالغ به تومان · ${escapePrintHtml(
    new Date().toLocaleDateString("fa-IR"),
  )}</div>
  <table>
    <colgroup>
      <col class="rank" />
      <col class="name" />
      <col class="sold" />
      <col class="price" />
      <col class="stock" />
    </colgroup>
    <thead>
      <tr>
        <th>رتبه</th>
        <th>نام محصول</th>
        <th>تعداد فروش</th>
        <th>قیمت</th>
        <th>موجودی</th>
      </tr>
    </thead>
    <tbody>${rows || `<tr><td colspan="5">موردی نیست</td></tr>`}</tbody>
  </table>
</body>
</html>`;

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.cssText =
    "position:fixed;left:0;top:0;width:0;height:0;border:0;opacity:0;pointer-events:none;z-index:-1";
  const cleanup = () => window.setTimeout(() => iframe.remove(), 400);
  iframe.onload = () => {
    const frameWindow = iframe.contentWindow;
    if (!frameWindow) {
      iframe.remove();
      return;
    }
    frameWindow.addEventListener("afterprint", cleanup, { once: true });
    frameWindow.focus();
    frameWindow.print();
  };
  document.body.appendChild(iframe);
  iframe.srcdoc = html;
}

export default function BestSellingPage() {
  const [products, setProducts] = useState<BestSellingProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = tokenCode();
    const fetchBestSelling = async () => {
      try {
        setLoading(true);
        const res = await apiRequestError(
          "Get",
          {},
          {},
          `/api/product/best-selling?limit=50`,
          true,
          true,
          token,
        );

        if (res.hasError) {
          console.error("Error fetching best selling products:", res.errorText);
          setProducts([]);
        } else {
          const data = Array.isArray(res)
            ? res
            : Array.isArray(res.data)
              ? res.data
              : [];
          setProducts(data);
        }
      } catch (error) {
        console.error("Error fetching best selling products:", error);
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };

    fetchBestSelling();
  }, []);

  if (loading) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "50vh",
          direction: "rtl",
        }}
      >
        <CircularProgress sx={{ color: "var(--admin-accent)" }} />
      </Box>
    );
  }

  return (
    <Box
      sx={{
        minHeight: "100vh",
        background: "var(--admin-bg-gradient)",
        paddingTop: { xs: "12px", md: "24px" },
        paddingBottom: { xs: "100px", md: "40px" },
        direction: "rtl",
      }}
    >
      <Container maxWidth="xl">
        <Box
          sx={{
            marginBottom: { xs: "12px", md: "16px" },
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            flexWrap: "wrap",
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <TrendingUpIcon
              sx={{
                fontSize: 22,
                color: "var(--admin-accent)",
              }}
            />
            <Typography
              sx={{
                fontSize: 16,
                fontWeight: "700",
                color: "var(--admin-text)",
              }}
            >
              محصولات پرفروش
            </Typography>
          </Box>

          {products.length > 0 && (
            <Button
              variant="outlined"
              size="small"
              startIcon={<PrintIcon sx={{ fontSize: 18 }} />}
              onClick={() => printBestSelling(products)}
              sx={{
                borderColor: "rgba(55, 84, 165, 0.45)",
                color: "var(--admin-text)",
                fontSize: 12,
                minHeight: 34,
                px: 1.5,
                "&:hover": {
                  borderColor: "var(--admin-accent)",
                  backgroundColor: "var(--admin-menu-hover)",
                },
              }}
            >
              پرینت
            </Button>
          )}
        </Box>

        {products.length === 0 ? (
          <Box
            sx={{
              textAlign: "center",
              padding: { xs: "40px 20px", md: "60px 40px" },
              backgroundColor: "var(--admin-surface)",
              borderRadius: "16px",
              border: "1px solid rgba(55, 84, 165, 0.3)",
            }}
          >
            <ShoppingCartIcon
              sx={{
                fontSize: { xs: "48px", md: "64px" },
                color: "var(--admin-text-secondary)",
                marginBottom: "16px",
              }}
            />
            <Typography
              sx={{
                color: "var(--admin-text-muted)",
                fontSize: 13,
              }}
            >
              محصولی یافت نشد
            </Typography>
          </Box>
        ) : (
          <>
            <Box sx={{ display: { xs: "none", md: "block" } }}>
              <TableContainer
                component={Paper}
                sx={{
                  backgroundColor: "var(--admin-surface)",
                  borderRadius: "12px",
                  border: "1px solid rgba(55, 84, 165, 0.3)",
                  overflowX: "auto",
                }}
              >
                <Table
                  aria-label="best selling products table"
                  sx={{ tableLayout: "fixed", minWidth: 720 }}
                >
                  <TableHead>
                    <TableRow>
                      <StyledTableCell align="center" sx={{ width: 64 }}>
                        رتبه
                      </StyledTableCell>
                      <StyledTableCell align="center" sx={{ width: 56 }}>
                        تصویر
                      </StyledTableCell>
                      <StyledTableCell align="right">نام محصول</StyledTableCell>
                      <StyledTableCell align="center" sx={{ width: 110 }}>
                        تعداد فروش
                      </StyledTableCell>
                      <StyledTableCell align="center" sx={{ width: 140 }}>
                        قیمت
                      </StyledTableCell>
                      <StyledTableCell align="center" sx={{ width: 90 }}>
                        موجودی
                      </StyledTableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {products.map((product, index) => (
                      <StyledTableRow key={product.id}>
                        <StyledTableCell align="center">
                          <Chip
                            label={`#${index + 1}`}
                            size="small"
                            sx={{
                              height: 22,
                              backgroundColor:
                                index < 3
                                  ? "var(--admin-accent)"
                                  : "rgba(120, 181, 104, 0.3)",
                              color: "var(--admin-text)",
                              fontWeight: "700",
                              fontSize: 11,
                              "& .MuiChip-label": { px: 0.75 },
                            }}
                          />
                        </StyledTableCell>
                        <StyledTableCell align="center">
                          <Avatar
                            src={product.image || "/placeholder-product.png"}
                            alt={product.name}
                            sx={{
                              width: 32,
                              height: 32,
                              borderRadius: "6px",
                              backgroundColor: "var(--admin-surface-alt)",
                              mx: "auto",
                            }}
                            variant="rounded"
                          />
                        </StyledTableCell>
                        <StyledTableCell align="right">
                          <Typography
                            sx={{
                              color: "var(--admin-text)",
                              fontSize: 12,
                              fontWeight: "600",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                            title={product.name}
                          >
                            {product.name}
                          </Typography>
                        </StyledTableCell>
                        <StyledTableCell align="center">
                          <Typography
                            sx={{
                              color: "var(--admin-accent)",
                              fontSize: 12,
                              fontWeight: "700",
                            }}
                          >
                            {formatNumber(product.total_sold || 0)}
                          </Typography>
                        </StyledTableCell>
                        <StyledTableCell align="center">
                          <Typography
                            sx={{
                              color: "var(--admin-accent)",
                              fontSize: 12,
                              fontWeight: "700",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {formatNumber(product.sale_price)} تومان
                          </Typography>
                        </StyledTableCell>
                        <StyledTableCell align="center">
                          <Typography
                            sx={{
                              color:
                                product.quantity !== undefined &&
                                product.quantity > 0
                                  ? "var(--admin-accent)"
                                  : "var(--admin-error)",
                              fontSize: 12,
                              fontWeight: "600",
                            }}
                          >
                            {product.quantity !== undefined
                              ? formatNumber(product.quantity)
                              : "-"}
                          </Typography>
                        </StyledTableCell>
                      </StyledTableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>

            <Box sx={{ display: { xs: "block", md: "none" } }}>
              <Grid container spacing={2}>
                {products.map((product, index) => (
                  <Grid item xs={12} sm={6} key={product.id}>
                    <Card
                      sx={{
                        backgroundColor: "var(--admin-surface)",
                        borderRadius: "16px",
                        border: "1px solid rgba(55, 84, 165, 0.3)",
                        height: "100%",
                        display: "flex",
                        flexDirection: "column",
                        position: "relative",
                      }}
                    >
                      <Box
                        sx={{
                          position: "absolute",
                          top: "8px",
                          left: "8px",
                          zIndex: 1,
                        }}
                      >
                        <Chip
                          label={`#${index + 1}`}
                          size="small"
                          sx={{
                            height: 22,
                            backgroundColor:
                              index < 3
                                ? "var(--admin-accent)"
                                : "rgba(120, 181, 104, 0.3)",
                            color: "var(--admin-text)",
                            fontWeight: "700",
                            fontSize: "11px",
                          }}
                        />
                      </Box>

                      <CardMedia
                        component="img"
                        height="140"
                        image={product.image || "/placeholder-product.png"}
                        alt={product.name}
                        sx={{
                          objectFit: "cover",
                          backgroundColor: "var(--admin-surface-alt)",
                        }}
                      />

                      <CardContent
                        sx={{
                          flexGrow: 1,
                          display: "flex",
                          flexDirection: "column",
                          padding: "12px",
                          "&:last-child": { pb: "12px" },
                        }}
                      >
                        <Typography
                          sx={{
                            color: "var(--admin-text)",
                            fontSize: "14px",
                            fontWeight: "600",
                            marginBottom: "12px",
                            minHeight: "40px",
                            display: "-webkit-box",
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: "vertical",
                            overflow: "hidden",
                          }}
                        >
                          {product.name}
                        </Typography>

                        <Box
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            marginBottom: "12px",
                            padding: "8px 12px",
                            backgroundColor: "var(--admin-menu-hover)",
                            borderRadius: "8px",
                          }}
                        >
                          <ShoppingCartIcon
                            sx={{
                              fontSize: "18px",
                              color: "var(--admin-accent)",
                            }}
                          />
                          <Typography
                            sx={{
                              color: "var(--admin-accent)",
                              fontSize: "14px",
                              fontWeight: "700",
                            }}
                          >
                            تعداد فروش: {formatNumber(product.total_sold || 0)}
                          </Typography>
                        </Box>

                        <Box
                          sx={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            marginTop: "auto",
                          }}
                        >
                          <Typography
                            sx={{
                              color: "var(--admin-text-muted)",
                              fontSize: "12px",
                            }}
                          >
                            قیمت:
                          </Typography>
                          <Typography
                            sx={{
                              color: "var(--admin-accent)",
                              fontSize: 13,
                              fontWeight: "700",
                            }}
                          >
                            {formatNumber(product.sale_price)} تومان
                          </Typography>
                        </Box>

                        {product.quantity !== undefined && (
                          <Box
                            sx={{
                              marginTop: "8px",
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                            }}
                          >
                            <Typography
                              sx={{
                                color: "var(--admin-text-muted)",
                                fontSize: "12px",
                              }}
                            >
                              موجودی:
                            </Typography>
                            <Typography
                              sx={{
                                color:
                                  product.quantity > 0
                                    ? "var(--admin-accent)"
                                    : "var(--admin-error)",
                                fontSize: "14px",
                                fontWeight: "600",
                              }}
                            >
                              {formatNumber(product.quantity)}
                            </Typography>
                          </Box>
                        )}
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </Box>
          </>
        )}
      </Container>
    </Box>
  );
}
