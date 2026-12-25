"use client";

import { Button } from "@mui/material";
import PrintOutlinedIcon from "@mui/icons-material/PrintOutlined";
import { adminButtonStartIconSx } from "@/app/admin/theme/adminTheme";

export default function AdminReportPrintButton({
  onClick,
  disabled,
  label = "پرینت",
}: {
  onClick: () => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <Button
      size="small"
      variant="outlined"
      startIcon={<PrintOutlinedIcon sx={{ fontSize: 16 }} />}
      disabled={disabled}
      onClick={onClick}
      sx={{
        ...adminButtonStartIconSx,
        color: "var(--admin-text)",
        borderColor: "var(--admin-border)",
        fontSize: 12,
        minHeight: 32,
        whiteSpace: "nowrap",
      }}
    >
      {label}
    </Button>
  );
}
