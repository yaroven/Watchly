import Skeleton from "@mui/material/Skeleton";

export default function VideoPlayerSkeleton() {
  return (
    <Skeleton variant="rectangular" animation="wave" sx={{ width: "100%", height: "auto", aspectRatio: "16 / 9", borderRadius: "22px" }} />
  );
}
