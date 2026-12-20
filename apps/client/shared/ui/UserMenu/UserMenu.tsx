"use client";

import LogoutIcon from "@mui/icons-material/Logout";
import ButtonBase from "@mui/material/ButtonBase";
import ListItemIcon from "@mui/material/ListItemIcon";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import endSession from "@shared/api/client/endSession";
import { getPathname } from "@shared/i18n/navigation";
import { APP } from "@shared/lib/routes";
import { useLoginPath } from "@shared/lib/use-login-path";
import { useViewer } from "@shared/lib/use-viewer";
import { selectMenuProps } from "@shared/mui/select";
import Avatar from "@shared/ui/Avatar";
import Button from "@shared/ui/Button";
import { useMutation } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useId, useState } from "react";

const AVATAR_SRC = "https://www.svgrepo.com/show/384670/account-avatar-profile-user.svg";

export default function UserMenu() {
  const t = useTranslations("shared.userMenu");
  const locale = useLocale();
  const viewer = useViewer();
  const signInPath = useLoginPath();
  const menuId = useId();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  const signOut = useMutation({
    mutationFn: endSession,
    onSuccess: () => window.location.assign(getPathname({ href: APP.DISCOVER, locale })),
  });

  if (viewer.status === "anonymous" && signOut.isIdle) {
    return (
      <Button variant="outlined" href={getPathname({ href: signInPath(), locale })} sx={{ flexShrink: 0, whiteSpace: "nowrap" }}>
        {t("signIn")}
      </Button>
    );
  }

  return (
    <>
      <ButtonBase
        onClick={(event) => setAnchor(event.currentTarget)}
        disabled={viewer.status !== "signed-in"}
        aria-label={t("open")}
        aria-haspopup="menu"
        aria-expanded={!!anchor}
        aria-controls={anchor ? menuId : undefined}
        sx={{ flexShrink: 0, borderRadius: "50%", "&.Mui-focusVisible": { outline: "2px solid", outlineOffset: "2px" } }}
      >
        <Avatar src={AVATAR_SRC} alt="" />
      </ButtonBase>

      <Menu
        id={menuId}
        anchorEl={anchor}
        open={!!anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={selectMenuProps.slotProps}
      >
        <MenuItem disabled={signOut.isPending || signOut.isSuccess} onClick={() => signOut.mutate()}>
          <ListItemIcon>
            <LogoutIcon fontSize="small" />
          </ListItemIcon>
          {t("signOut")}
        </MenuItem>
      </Menu>
    </>
  );
}
