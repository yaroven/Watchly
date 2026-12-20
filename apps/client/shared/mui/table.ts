export const headCellSx = {
  color: "text.secondary",
  fontWeight: 700,
  textTransform: "uppercase",
  letterSpacing: "0.06em",
  fontSize: "12px",
};

export const wideCellSx = { display: { xs: "none", sm: "table-cell" } };

export const wideHeadCellSx = { ...headCellSx, ...wideCellSx };
