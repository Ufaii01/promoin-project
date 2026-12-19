import { Bell, BellRing } from "lucide-react";
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { meApi } from "../api/me";
import { useAuth } from "../auth/AuthContext";
import { useToast } from "./Toast";

/** Lonceng brand (FR-15): ikuti brand supaya promo barunya masuk notifikasi. */
export function FollowBrandButton({ brandId, brandName }: { brandId: number; brandName: string }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [following, setFollowing] = useState<boolean>();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) {
      setFollowing(false);
      return;
    }
    let active = true;
    setFollowing(undefined);
    meApi
      .brandReminders()
      .then((list) => active && setFollowing(list.some((b) => b.id === brandId)))
      .catch(() => active && setFollowing(false));
    return () => {
      active = false;
    };
  }, [user, brandId]);

  async function onClick() {
    if (!user) {
      navigate(`/masuk?next=${encodeURIComponent(location.pathname + location.search)}`);
      return;
    }
    const was = following === true;
    setFollowing(!was);
    setBusy(true);
    try {
      await (was ? meApi.unfollowBrand(brandId) : meApi.followBrand(brandId));
      toast(was ? `Lonceng ${brandName} dimatikan` : `Lonceng aktif. Promo baru dari ${brandName} akan masuk notifikasi`);
    } catch (e) {
      setFollowing(was);
      toast((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  const on = following === true;
  const Icon = on ? BellRing : Bell;
  return (
    <button
      type="button"
      className="btn btn-bell"
      aria-pressed={on}
      disabled={busy || following === undefined}
      onClick={onClick}
    >
      <Icon size={18} aria-hidden="true" />
      {on ? "Lonceng aktif" : "Aktifkan lonceng"}
    </button>
  );
}
