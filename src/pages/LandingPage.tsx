import { useState, useMemo, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Car, ChevronDown, ChevronLeft, ChevronRight, Clock, Hotel, LogOut, Menu, Sun, Moon, UserRound, Wifi, X } from "lucide-react";
import { useTheme } from "@/theme";
import { LANGUAGES, useTranslation } from "@/i18n";
import { BookingStateService } from "@/services/bookingState";
import { useRooms, useCreateGuest, useCreateBooking, useLogout } from "@/hooks/api";
import { useAuthStore, getUserDisplayName, normalizeRole } from "@/store/authStore";
import { ROOM_STATUS_LABELS, ROOM_TYPE_LABELS, toNumeric } from "@/lib/mappers";
import { extractApiErrorMessage } from "@/lib/axios";
import { formatUzPhoneInput, isCompleteUzPhone, normalizePhoneForApi } from "@/lib/phone";
import { useToast } from "@/hooks/useToast";
import { AuthRequiredModal } from "@/components/bookings/AuthRequiredModal";
import type { RoomTypeEnum } from "@/types/api";

type FacilityKey = "wifi" | "parking" | "transfer" | "reception" | "spa" | "breakfast" | "security" | "meeting";

interface GuestReview {
  id: string;
  name: string;
  contextKey: string;
  textKey: string;
  rating: number;
}

const SAMPLE_REVIEWS: GuestReview[] = [
  {
    id: "sample-dilshod",
    name: "Dilshod Qodirov",
    contextKey: "landing.review.context.business",
    textKey: "landing.review.text.1",
    rating: 5,
  },
  {
    id: "sample-yulduz",
    name: "Yulduz Eshonqulova",
    contextKey: "landing.review.context.family",
    textKey: "landing.review.text.2",
    rating: 5,
  },
  {
    id: "sample-azizbek",
    name: "Azizbek Norov",
    contextKey: "landing.review.context.guest",
    textKey: "landing.review.text.3",
    rating: 5,
  },
  {
    id: "sample-madina",
    name: "Madina Tursunova",
    contextKey: "landing.review.context.short",
    textKey: "landing.review.text.4",
    rating: 5,
  },
  {
    id: "sample-jasur",
    name: "Jasur Aliyev",
    contextKey: "landing.review.context.business2",
    textKey: "landing.review.text.5",
    rating: 5,
  },
  {
    id: "sample-malika",
    name: "Malika Karimova",
    contextKey: "landing.review.context.family",
    textKey: "landing.review.text.6",
    rating: 5,
  },
];

const FACILITY_TRANSLATION_KEYS: Record<FacilityKey, { titleKey: string; descriptionKey: string; itemKeys: string[] }> = {
  wifi: { titleKey: "landing.public.wifiTitle", descriptionKey: "landing.public.wifiDesc", itemKeys: ["landing.public.facility.wifi.item1", "landing.public.facility.wifi.item2"] },
  parking: { titleKey: "landing.public.parkingTitle", descriptionKey: "landing.public.parkingDesc", itemKeys: ["landing.public.facility.parking.item1", "landing.public.facility.parking.item2"] },
  transfer: { titleKey: "landing.public.transfer", descriptionKey: "landing.public.transferDesc", itemKeys: ["landing.public.facility.transfer.item1", "landing.public.facility.transfer.item2"] },
  reception: { titleKey: "landing.public.receptionTitle", descriptionKey: "landing.public.receptionDesc", itemKeys: ["landing.public.facility.reception.item1", "landing.public.facility.reception.item2", "landing.public.facility.reception.item3"] },
  spa: { titleKey: "landing.public.spa", descriptionKey: "landing.public.spaDesc", itemKeys: ["landing.public.facility.spa.item1", "landing.public.facility.spa.item2"] },
  breakfast: { titleKey: "landing.public.breakfast", descriptionKey: "landing.public.breakfastDesc", itemKeys: ["landing.facility.breakfastTime", "landing.facility.buffet"] },
  security: { titleKey: "landing.public.security", descriptionKey: "landing.public.securityDesc", itemKeys: ["landing.facility.cameras", "landing.facility.inRoomSafe"] },
  meeting: { titleKey: "landing.public.meeting", descriptionKey: "landing.public.meetingDesc", itemKeys: ["landing.facility.capacity20", "landing.facility.projector", "landing.facility.sound"] },
};

interface DisplayRoomItem {
  id: number;
  roomNumber: string;
  name: string;
  type: string;
  desc: string;
  price: number;
  capacity: string;
  chips: string[];
  amenities: string[];
  tag: string;
  colorA: string;
  colorB: string;
  imageUrl?: string;
  isAvailable: boolean;
  isCleaning: boolean;
  availabilityLabel: string;
}

const ROOM_TYPE_METADATA: Record<
  string,
  {
    name: string;
    desc: string;
    defaultPrice: number;
    chips: string[];
    amenities: string[];
    tag: string;
    colorA: string;
    colorB: string;
  }
> = {
  Standart: {
    name: "Standart",
    desc: "Ikki kishilik qulay xona, shahar manzarasi.",
    defaultPrice: 350000,
    chips: ["22 m²", "Wi-Fi"],
    amenities: ["Konditsioner", "Bepul Wi-Fi", "Televizor", "Fen", "Xalat", "Shahar manzarasi"],
    tag: "Tejamkor",
    colorA: "#334155",
    colorB: "#64748b",
  },
  Deluxe: {
    name: "Deluxe",
    desc: "Keng xona, ish stoli va mini-bar bilan.",
    defaultPrice: 550000,
    chips: ["34 m²", "King size", "Mini-bar"],
    amenities: ["Konditsioner", "Bepul Wi-Fi", "Televizor", "Fen", "Xalat", "King size yotoq", "Ish stoli", "Mini-bar"],
    tag: "Ommabop",
    colorA: "#1e293b",
    colorB: "#c8a15a",
  },
  Suite: {
    name: "Suite",
    desc: "Alohida mehmonxona va yotoqxonali lyuks.",
    defaultPrice: 900000,
    chips: ["58 m²", "2 xonali", "Vanna"],
    amenities: ["Konditsioner", "Bepul Wi-Fi", "Televizor", "Fen", "Xalat", "2 xonali", "Alohida yotoqxona", "Vanna"],
    tag: "Premium",
    colorA: "#0b1220",
    colorB: "#8b6f3a",
  },
  President: {
    name: "President",
    desc: "Eng yuqori darajadagi hashamat, keng shahar panoramasi va maxsus VIP xizmat.",
    defaultPrice: 1500000,
    chips: ["85 m²", "King size", "VIP xizmat"],
    amenities: ["Konditsioner", "Bepul Wi-Fi", "Televizor", "Fen", "Xalat", "King size yotoq", "VIP xizmat", "Bepul transfer"],
    tag: "Eksklyuziv",
    colorA: "#0f172a",
    colorB: "#b45309",
  },
};

const ROOM_DESCRIPTION_KEYS: Record<string, string> = {
  Standart: "landing.roomDesc.standard",
  Deluxe: "landing.roomDesc.deluxe",
  Suite: "landing.roomDesc.suite",
  President: "landing.roomDesc.president",
};

const ROOM_LABEL_KEYS: Record<string, string> = {
  Konditsioner: "landing.amenity.airConditioning",
  "Bepul Wi-Fi": "landing.public.freeWifi",
  Televizor: "landing.amenity.tv",
  Fen: "landing.amenity.hairDryer",
  Xalat: "landing.amenity.robe",
  "Shahar manzarasi": "landing.amenity.cityView",
  "King size yotoq": "landing.amenity.kingBed",
  "Ish stoli": "landing.amenity.desk",
  "Mini-bar": "landing.amenity.minibar",
  "2 xonali": "landing.amenity.twoRooms",
  "Alohida yotoqxona": "landing.amenity.separateBedroom",
  Vanna: "landing.amenity.bath",
  "VIP xizmat": "landing.amenity.vip",
  "Bepul transfer": "landing.amenity.transfer",
  "Qulay sharoit": "landing.amenity.comfort",
};

const ROOM_TAG_KEYS: Record<string, string> = {
  Tejamkor: "landing.roomTag.budget",
  Ommabop: "landing.roomTag.popular",
  Premium: "landing.roomTag.premium",
  Eksklyuziv: "landing.roomTag.exclusive",
  Maxsus: "landing.roomTag.special",
};

interface ExtraService {
  k: "b" | "t" | "l";
  price: number;
  perNight: boolean;
}

const EXTRAS: ExtraService[] = [
  { k: "b", price: 60000, perNight: true },
  { k: "t", price: 120000, perNight: false },
  { k: "l", price: 100000, perNight: false },
];

const fmt = (n: number, locale: string) => n.toLocaleString(locale);
const isoDate = (d: Date) => d.toISOString().slice(0, 10);
const formatDateDisplay = (v: string, locale: string) => {
  const date = new Date(`${v}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? v
    : date.toLocaleDateString(locale, { day: "2-digit", month: "short", year: "numeric" });
};

export default function LandingPage() {
  const { isDark, toggleTheme } = useTheme();
  const { t, locale, setLocale, translateRoomType } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const guestLabel = (value: string) => {
    if (value === "1 kishi") return t("landing.public.oneGuest");
    if (value === "2 kishi") return t("landing.public.twoGuests");
    if (value === "3 kishi") return t("landing.public.threeGuests");
    if (value === "4 kishi") return t("landing.public.fourGuests");
    return value;
  };
  const authUser = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const logoutMutation = useLogout();
  const { error: toastError } = useToast();
  const createGuestMutation = useCreateGuest();
  const createBookingMutation = useCreateBooking();
  const { data: rooms = [] } = useRooms(undefined);

  const currentUser = isAuthenticated && authUser
    ? {
        id: String(authUser.id),
        name: getUserDisplayName(authUser),
        username: authUser.username,
        role: normalizeRole(authUser.role) || authUser.role,
        phone: authUser.phone ?? undefined,
      }
    : null;
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    document.title = t("landing.public.title");
  }, [t]);

  const [showAllRooms, setShowAllRooms] = useState(false);
  const [isSmallScreen, setIsSmallScreen] = useState(false);
  const [isMapActive, setIsMapActive] = useState(false);
  const landingRef = useRef<HTMLDivElement>(null);
  const roomsTrackRef = useRef<HTMLDivElement>(null);
  const [roomScrollState, setRoomScrollState] = useState({ canPrevious: false, canNext: false });

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 560px)");
    const updateScreenSize = () => setIsSmallScreen(mediaQuery.matches);
    updateScreenSize();
    mediaQuery.addEventListener("change", updateScreenSize);
    return () => mediaQuery.removeEventListener("change", updateScreenSize);
  }, []);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileNavOpen(false);
    };
    const handleResize = () => {
      if (window.innerWidth > 1100) setMobileNavOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleResize);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleResize);
    };
  }, [mobileNavOpen]);

  const toggleMap = () => {
    setIsMapActive(!isMapActive);
  };

  useEffect(() => {
    document.addEventListener('click', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('click', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleClickOutside = (event: MouseEvent) => {
    if (event.target instanceof Node) {
      const mapWrapper = document.querySelector('.map-wrapper');
      if (mapWrapper && !mapWrapper.contains(event.target)) {
        setIsMapActive(false);
      }
    }
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      setIsMapActive(false);
    }
  };

  useEffect(() => {
    const root = landingRef.current;
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const revealElements = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]"))
      .filter((element) => !element.classList.contains("is-visible"));
    if (!("IntersectionObserver" in window)) {
      revealElements.forEach((element) => element.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.remove("reveal-pending");
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealElements.forEach((element) => {
      element.classList.add("reveal-pending");
      observer.observe(element);
    });

    return () => {
      observer.disconnect();
      revealElements.forEach((element) => element.classList.remove("reveal-pending"));
    };
  }, [rooms.length, showAllRooms]);

  // Sanalar
  const todayIso = useMemo(() => isoDate(new Date()), []);
  const [checkIn, setCheckIn] = useState<string>(() => isoDate(new Date(Date.now() + 864e5)));
  const [checkOut, setCheckOut] = useState<string>(() => isoDate(new Date(Date.now() + 3 * 864e5)));
  const [guests, setGuests] = useState<string>("2 kishi");

  // Har bir backend xonasi landing sahifada alohida ko'rsatiladi
  const displayRooms: DisplayRoomItem[] = useMemo(() => {
    const typeMap: Record<RoomTypeEnum, string> = {
      single: "Standart",
      double: "Deluxe",
      lux: "Suite",
      family: "President",
    };

    const safeRooms = Array.isArray(rooms) ? rooms : [];
    return safeRooms.map((room) => {
      const typeName = typeMap[room.room_type] ?? "Standart";
      const meta = ROOM_TYPE_METADATA[typeName] || {
        name: ROOM_TYPE_LABELS[room.room_type] ?? typeName,
        desc: "",
        defaultPrice: 400000,
        chips: ["Wi-Fi", "Qulay sharoit"],
        amenities: ["Konditsioner", "Bepul Wi-Fi", "Televizor", "Fen", "Xalat"],
        tag: "Maxsus",
        colorA: "#1e293b",
        colorB: "#64748b",
      };

      const capacity = t("landing.capacity").replace("{n}", String(room.capacity || 2));
      const translateRoomLabel = (label: string) =>
        ROOM_LABEL_KEYS[label] ? t(ROOM_LABEL_KEYS[label]) : label;
      const chips = [capacity, ...meta.chips.map(translateRoomLabel)];
      const descKey = ROOM_DESCRIPTION_KEYS[typeName];
      const translatedType = ROOM_TYPE_LABELS[room.room_type] ?? translateRoomType(typeName);
      const roomNumber = room.room_number ?? room.number ?? "";
      const roomPrice = room.price ?? room.price_per_night ?? "0";
      const roomStatus = room.status ?? (room.is_active ? "available" : "maintenance");

      return {
        id: room.id,
        roomNumber,
        name: translatedType,
        type: typeName,
        desc: descKey
          ? t(descKey)
          : t("landing.public.defaultRoomDesc").replace("{type}", translatedType),
        price: toNumeric(roomPrice),
        capacity,
        chips,
        amenities: meta.amenities.map(translateRoomLabel),
        tag: ROOM_TAG_KEYS[meta.tag] ? t(ROOM_TAG_KEYS[meta.tag]) : meta.tag,
        colorA: meta.colorA,
        colorB: meta.colorB,
        imageUrl: undefined,
        isAvailable: roomStatus === "available",
        isCleaning: roomStatus === "cleaning",
        availabilityLabel: ROOM_STATUS_LABELS[roomStatus] ?? roomStatus,
      };
    });
  }, [rooms, t, translateRoomType]);
  const roomPreviewCount = isSmallScreen ? 2 : 3;
  const visibleRooms = showAllRooms ? displayRooms : displayRooms.slice(0, roomPreviewCount);

  useEffect(() => {
    const track = roomsTrackRef.current;
    if (!track) return;

    const updateScrollState = () => {
      const nextState = {
        canPrevious: track.scrollLeft > 2,
        canNext: track.scrollLeft + track.clientWidth < track.scrollWidth - 2,
      };
      setRoomScrollState((currentState) =>
        currentState.canPrevious === nextState.canPrevious && currentState.canNext === nextState.canNext
          ? currentState
          : nextState
      );
    };

    updateScrollState();
    track.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener("resize", updateScrollState);
    return () => {
      track.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
    };
  }, [isSmallScreen, showAllRooms, visibleRooms.length]);

  const scrollRooms = (direction: -1 | 1) => {
    const track = roomsTrackRef.current;
    if (!track) return;
    const cards = Array.from(track.querySelectorAll<HTMLElement>(".room"));
    if (cards.length === 0) return;

    const gap = Number.parseFloat(getComputedStyle(track).columnGap) || 0;
    const step = cards[0].getBoundingClientRect().width + gap;
    const currentIndex = Math.round(track.scrollLeft / step);
    const nextIndex = Math.max(0, Math.min(cards.length - 1, currentIndex + direction));
    track.scrollTo({ left: nextIndex * step, behavior: "smooth" });
  };

  // Modal holati
  const [modalOpen, setModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingTargetRoom, setPendingTargetRoom] = useState<DisplayRoomItem | null>(null);
  const [selectedRoomId, setSelectedRoomId] = useState<number | null>(null);
  const [modalStep, setModalStep] = useState<number>(0);
  const [selectedExtras, setSelectedExtras] = useState<Record<string, boolean>>({});
  const [detailsRoom, setDetailsRoom] = useState<DisplayRoomItem | null>(null);
  const [selectedFacility, setSelectedFacility] = useState<FacilityKey | null>(null);
  const [bookingLoading, setBookingLoading] = useState(false);
  
  // Mehmon shaxsiy ma'lumotlari
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("+998 ");
  const [guestPassport, setGuestPassport] = useState("");
  const [guestAddress, setGuestAddress] = useState("");

  const handleGuestPhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setGuestPhone(formatUzPhoneInput(e.target.value));
  };

  const handlePassportChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const cleaned = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 9);
    let formatted = cleaned;
    if (cleaned.length > 2) {
      formatted = cleaned.slice(0, 2) + " " + cleaned.slice(2);
    }
    setGuestPassport(formatted);
  };

  const [payMethod, setPayMethod] = useState<"hotel" | "card">("hotel");
  const [bookingCode, setBookingCode] = useState("");
  const [formError, setFormError] = useState("");

  const selectedRoom = useMemo(() => {
    if (selectedRoomId === null) return null;
    return displayRooms.find((r) => r.id === selectedRoomId) || null;
  }, [selectedRoomId, displayRooms]);

  // Kechalar soni hisobi
  const nightsCount = useMemo(() => {
    if (!checkIn || !checkOut) return 0;
    const diff = Math.round((new Date(checkOut).getTime() - new Date(checkIn).getTime()) / 864e5);
    return Math.max(0, diff) || 0;
  }, [checkIn, checkOut]);

  // Jami narx hisobi
  const calculateTotal = useMemo(() => {
    if (!selectedRoom) return 0;
    let total = selectedRoom.price * nightsCount;
    EXTRAS.forEach((e) => {
      if (selectedExtras[e.k]) {
        total += e.price * (e.perNight ? nightsCount : 1);
      }
    });
    return total;
  }, [selectedRoom, nightsCount, selectedExtras]);

  // Modalni ochish
  const handleOpenBooking = (roomId: number) => {
    const targetRoom = displayRooms.find((room) => room.id === roomId) || null;

    if (!isAuthenticated) {
      const pendingData = {
        roomId,
        roomName: targetRoom ? `#${targetRoom.roomNumber} · ${targetRoom.name}` : undefined,
        roomNumber: targetRoom ? targetRoom.roomNumber : undefined,
        checkIn,
        checkOut,
        guests,
        roomPrice: targetRoom ? targetRoom.price : undefined,
        payMethod,
      };
      BookingStateService.savePendingBooking(pendingData);
      setPendingTargetRoom(targetRoom);
      navigate("/login", {
        replace: true,
        state: { fromBooking: true, from: "/" },
      });
      return;
    }

    if (currentUser?.name && !guestName) setGuestName(currentUser.name);
    if (currentUser?.phone && guestPhone === "+998 ") {
      setGuestPhone(formatUzPhoneInput(currentUser.phone));
    }

    setSelectedRoomId(roomId);
    setSelectedExtras({});
    setPayMethod("hotel");
    setModalStep(0);
    setFormError("");
    setModalOpen(true);
  };

  const handleAuthModalLogin = () => {
    setAuthModalOpen(false);
    navigate("/login", { state: { fromBooking: true } });
  };

  const handleAuthModalRegister = () => {
    setAuthModalOpen(false);
    navigate("/register", { state: { fromBooking: true } });
  };

  // Modalni yopish
  const handleCloseModal = () => {
    setModalOpen(false);
  };

  useEffect(() => {
    if (!location.state?.resumeBooking) return;
    if (!isAuthenticated) return;

    const pending = BookingStateService.getPendingBooking();
    if (!pending) return;

    setCheckIn(pending.checkIn);
    setCheckOut(pending.checkOut);
    setGuests(pending.guests);
    setPayMethod(pending.payMethod || "hotel");
    setSelectedRoomId(pending.roomId);
    setSelectedExtras({});
    setModalStep(0);
    setFormError("");
    setModalOpen(true);

    if (currentUser?.name) setGuestName(currentUser.name);
    if (currentUser?.phone) setGuestPhone(formatUzPhoneInput(currentUser.phone));

    BookingStateService.clearPendingBooking();
  }, [location.state, isAuthenticated, currentUser?.name, currentUser?.phone]);

  const handleOpenRoomDetails = (room: DisplayRoomItem) => {
    setDetailsRoom(room);
  };

  const handleCloseRoomDetails = () => {
    setDetailsRoom(null);
  };

  useEffect(() => {
    document.body.style.overflow =
      modalOpen || detailsRoom || selectedFacility || authModalOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [modalOpen, detailsRoom, selectedFacility, authModalOpen]);

  // ESC orqali yopish
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (authModalOpen) setAuthModalOpen(false);
        if (modalOpen) handleCloseModal();
        if (detailsRoom) handleCloseRoomDetails();
        if (selectedFacility) setSelectedFacility(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalOpen, detailsRoom, selectedFacility, authModalOpen]);

  // Bronni tasdiqlash (Backend API orqali xavfsiz bron qilish)
  const handleConfirmBooking = async () => {
    const trimmedName = guestName.trim();
    const cleanPassport = guestPassport.trim();
    const cleanAddress = guestAddress.trim();

    if (trimmedName.length < 3) {
      setFormError(t("landing.public.nameRequired"));
      return;
    }
    if (!isCompleteUzPhone(guestPhone)) {
      setFormError(t("landing.public.phoneRequired"));
      return;
    }
    if (cleanPassport.length < 7) {
      setFormError(t("landing.public.passportRequired"));
      return;
    }
    if (cleanAddress.length < 3) {
      setFormError(t("landing.public.addressRequired"));
      return;
    }
    if (!selectedRoom) {
      setFormError(t("landing.public.noRoomSelected"));
      return;
    }

    setBookingLoading(true);
    setFormError("");

    try {
      const createdGuest = await createGuestMutation.mutateAsync({
        full_name: trimmedName,
        phone: normalizePhoneForApi(guestPhone) ?? guestPhone.trim(),
        passport_number: cleanPassport || "N/A",
        notes: `${t("landing.public.onlineBooking")} (${payMethod === "card" ? t("landing.public.payByCard") : t("landing.public.hotelPayment")}) · ${cleanAddress}`,
      });

      const guestCountNum = Number.parseInt(guests, 10) || 1;
      const createdBooking = await createBookingMutation.mutateAsync({
        guest: createdGuest.id,
        room: selectedRoom.id,
        check_in_date: checkIn,
        check_out_date: checkOut,
        number_of_guests: guestCountNum,
        status: "pending",
        payment_status: payMethod === "card" ? "paid" : "unpaid",
      });

      setBookingCode(createdBooking.booking_reference || `OG-${createdBooking.id}`);
      BookingStateService.clearPendingBooking();
      setModalStep(1);
    } catch (err) {
      const msg = extractApiErrorMessage(err, t("landing.public.bookingError"));
      setFormError(msg);
      toastError(msg);
    } finally {
      setBookingLoading(false);
    }
  };

  return (
    <div ref={landingRef} className={`landing-page-root ${isDark ? "dark" : ""}`} data-theme={isDark ? "dark" : "light"}>
      {/* HEADER */}
      <header className="landing-header">
        <div className="wrap nav" data-reveal>
          <a className="logo" href="#top">
            <i aria-hidden="true"><Hotel size={20} /></i>
            <span>Origin Hotel</span>
          </a>
          <nav className="nav-links" aria-label={t("landing.public.menu")}>
            <a className="l" href="#xonalar">{t("nav.rooms")}</a>
            <a className="l" href="#qulayliklar">{t("landing.public.amenities")}</a>
            <a className="l" href="#sharhlar">{t("nav.reviews")}</a>
            <a className="l" href="#manzil">{t("landing.public.address")}</a>
          </nav>
          <div className="nav-actions">
            <select
              aria-label={t("common.language")}
              value={locale}
              onChange={(event) => {
                const language = LANGUAGES.find((item) => item.code === event.target.value);
                if (language) setLocale(language.code);
              }}
              style={{ borderRadius: 8, padding: "7px 8px", color: "inherit", background: isDark ? "#111" : "#fff" }}
            >
              {LANGUAGES.map((language) => (
                <option key={language.code} value={language.code}>{language.label}</option>
              ))}
            </select>
            <button
              className={`theme-toggle-btn ${isDark ? "theme-toggle-dark" : "theme-toggle-light"}`}
              id="theme"
              aria-label={isDark ? t("landing.public.lightTheme") : t("landing.public.darkTheme")}
              onClick={(e) => toggleTheme({ x: e.clientX, y: e.clientY })}
              title={isDark ? t("landing.public.light") : t("landing.public.dark")}
            >
              {isDark ? <Sun size={19} strokeWidth={2.1} /> : <Moon size={19} strokeWidth={2.1} />}
            </button>
            {currentUser ? (
              <div className="account-menu">
                <button
                  type="button"
                  className="account-menu-button"
                  aria-haspopup="menu"
                  aria-expanded={accountMenuOpen}
                  onClick={() => setAccountMenuOpen((open) => !open)}
                >
                  <span className="account-avatar"><UserRound size={16} /></span>
                  <span className="account-name">{currentUser.name}</span>
                  <ChevronDown size={14} className={accountMenuOpen ? "account-chevron open" : "account-chevron"} />
                </button>
                {accountMenuOpen && (
                  <div className="account-dropdown" role="menu">
                    <div className="account-dropdown-head">
                      <b>{currentUser.name}</b>
                      <span>
                        {currentUser.role === "GUEST"
                          ? t("landing.public.guestRole")
                          : currentUser.role === "MANAGER"
                            ? t("landing.public.managerRole")
                            : currentUser.role === "ADMIN"
                              ? t("landing.public.adminRole")
                              : t("landing.public.staffRole")}
                      </span>
                    </div>
                    {currentUser.role !== "GUEST" && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          navigate(currentUser.role === "ADMIN" ? "/admin" : currentUser.role === "MANAGER" ? "/manager" : "/staff");
                        }}
                      >
                        {t("landing.public.dashboard")}
                      </button>
                    )}
                    <button
                      type="button"
                      role="menuitem"
                      className="account-logout"
                      onClick={() => {
                        logoutMutation.mutate();
                        setAccountMenuOpen(false);
                      }}
                    >
                      <LogOut size={15} />
                      {t("nav.logout")}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/login" className="login-btn" title={t("nav.login")}>
                {t("nav.login")}
              </Link>
            )}
            <button
              className="btn nav-book-btn"
              onClick={() => {
                setMobileNavOpen(false);
                const el = document.getElementById("xonalar");
                if (el) el.scrollIntoView({ behavior: "smooth" });
              }}
            >
              {t("landing.public.book")}
            </button>
            <button
              type="button"
              className="mobile-nav-toggle"
              aria-label={mobileNavOpen ? t("common.close") : t("landing.public.menu")}
              aria-expanded={mobileNavOpen}
              aria-controls="landing-mobile-nav"
              onClick={() => setMobileNavOpen((open) => !open)}
            >
              {mobileNavOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        {mobileNavOpen && (
          <div id="landing-mobile-nav" className="mobile-nav-panel">
            <div className="wrap mobile-nav-inner">
              <a href="#xonalar" onClick={() => setMobileNavOpen(false)}>{t("nav.rooms")}</a>
              <a href="#qulayliklar" onClick={() => setMobileNavOpen(false)}>{t("landing.public.amenities")}</a>
              <a href="#sharhlar" onClick={() => setMobileNavOpen(false)}>{t("nav.reviews")}</a>
              <a href="#manzil" onClick={() => setMobileNavOpen(false)}>{t("landing.public.address")}</a>
              <button
                type="button"
                className="btn dk mobile-nav-cta"
                onClick={() => {
                  setMobileNavOpen(false);
                  const el = document.getElementById("xonalar");
                  if (el) el.scrollIntoView({ behavior: "smooth" });
                }}
              >
                {t("landing.public.book")}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* MAIN CONTENT */}
      <main id="top">
        {/* HERO SECTION */}
        <div className="landing-hero">
          <div className="ph" role="img" aria-label="Origin Hotel"></div>
          <div className="wrap">
            <div data-reveal>
              <div className="badge">
                {t("landing.public.heroBadge")}
              </div>
              <h1 className="serif">
                {t("landing.public.heroTitle")}
              </h1>
              <p>
                {t("landing.public.heroText")}
              </p>
              <ul className="hero-trust" aria-label={t("landing.public.trust")}>
                <li><Wifi size={18} aria-hidden="true" />{t("landing.public.freeWifi")}</li>
                <li><Clock size={18} aria-hidden="true" />{t("landing.public.reception247")}</li>
                <li><Car size={18} aria-hidden="true" />{t("landing.public.freeParking")}</li>
              </ul>
              <div className="cta">
                <a className="btn" href="#bron">
                  {t("landing.public.book")}
                </a>
                <a className="btn o" href="#xonalar">
                  {t("landing.public.viewRooms")}
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* SEARCH PANEL */}
        <div className="wrap search" id="bron">
          <div className="panel" data-reveal>
            <div className="search-heading">
              <h2>{t("landing.public.book")}</h2>
              <p>{t("landing.public.searchSubtitle")}</p>
            </div>
            <div className="sg">
              <div>
                <label htmlFor="checkin-date">{t("bookings.checkIn")}</label>
                <input
                  type="date"
                  id="checkin-date"
                  min={todayIso}
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="checkout-date">{t("landing.public.checkout")}</label>
                <input
                  type="date"
                  id="checkout-date"
                  min={checkIn || todayIso}
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="guests-select">{t("landing.quick.guests")}</label>
                <select
                  id="guests-select"
                  value={guests}
                  onChange={(e) => setGuests(e.target.value)}
                >
                  <option value="1 kishi">{t("landing.public.oneGuest")}</option>
                  <option value="2 kishi">{t("landing.public.twoGuests")}</option>
                  <option value="3 kishi">{t("landing.public.threeGuests")}</option>
                  <option value="4 kishi">{t("landing.public.fourGuests")}</option>
                </select>
              </div>
              <button
                className="btn dk"
                onClick={() => {
                  const el = document.getElementById("xonalar");
                  if (el) el.scrollIntoView({ behavior: "smooth" });
                }}
              >
                {t("landing.public.searchRooms")}
              </button>
            </div>
            <div className="info">
              {nightsCount > 0 ? (
                <>
                  {t("landing.public.selectedDates")
                    .replace("{nights}", String(nightsCount))
                    .replace("{guests}", guestLabel(guests))}
                </>
              ) : (
                t("landing.public.invalidDates")
              )}
            </div>
          </div>
        </div>

        {/* XONALAR SECTION */}
        <section id="xonalar">
          <div className="wrap">
            <div className="h">
              <h2 className="serif">{t("landing.public.roomsTitle")}</h2>
              <p>{t("landing.public.roomsSubtitle")}</p>
            </div>
            <div className="rooms-carousel">
              {isSmallScreen && displayRooms.length > 1 && (
                <button
                  type="button"
                  className="rooms-arrow rooms-arrow-previous"
                  aria-label={t("landing.public.previousRooms")}
                  onClick={() => scrollRooms(-1)}
                  disabled={!roomScrollState.canPrevious}
                >
                  <ChevronLeft size={20} aria-hidden="true" />
                </button>
              )}
              <div
                className={`rooms${visibleRooms.length === 1 ? " rooms--single" : visibleRooms.length === 2 ? " rooms--double" : ""}`}
                ref={roomsTrackRef}
              >
                {visibleRooms.map((room, roomIndex) => (
                <article key={room.id} className="room" data-reveal>
                  <div className="pic">
                    {room.imageUrl ? (
                      <img
                        src={room.imageUrl}
                        alt={t("landing.public.roomAlt").replace("{number}", room.roomNumber).replace("{type}", room.name)}
                        loading={roomIndex < roomPreviewCount ? "eager" : "lazy"}
                        decoding="async"
                      />
                    ) : (
                      <svg viewBox="0 0 400 210" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                        <defs>
                          <linearGradient id={`scene-grad-${room.id}`} x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0" stopColor={room.colorA} />
                            <stop offset="1" stopColor={room.colorB} />
                          </linearGradient>
                        </defs>
                        <rect width="400" height="210" fill={`url(#scene-grad-${room.id})`} />
                        <rect x="250" y="30" width="110" height="90" rx="6" fill="rgba(255,255,255,.18)" />
                        <path d="M305 30v90M250 75h110" stroke="rgba(255,255,255,.4)" strokeWidth="3" />
                        <rect x="40" y="110" width="220" height="60" rx="10" fill="#f8fafc" />
                        <rect x="40" y="100" width="40" height="35" rx="8" fill="#e2e8f0" />
                        <rect x="90" y="100" width="40" height="35" rx="8" fill="#e2e8f0" />
                        <rect x="40" y="140" width="220" height="40" rx="8" fill="rgba(15,23,42,.55)" />
                        <rect x="30" y="170" width="12" height="22" fill="#0b1220" />
                        <rect x="258" y="170" width="12" height="22" fill="#0b1220" />
                        <rect x="0" y="192" width="400" height="18" fill="rgba(0,0,0,.25)" />
                      </svg>
                    )}
                    <span className="tag">{room.tag}</span>
                    <span className={`avail-tag ${room.isAvailable ? "ok" : room.isCleaning ? "cleaning" : "busy"}`}>
                      {room.availabilityLabel}
                    </span>
                  </div>
                  <div className="rb">
                    <h3>{room.roomNumber} · {room.name}</h3>
                    <p>{room.desc}</p>
                    <div className="chips">
                      {room.chips.map((c) => (
                        <span key={c}>{c}</span>
                      ))}
                    </div>
                    <button className="room-details-button" onClick={() => handleOpenRoomDetails(room)}>
                      {t("landing.public.details")} <ChevronRight size={16} aria-hidden="true" />
                    </button>
                    <div className="rf">
                      <div className="price">
                        {fmt(room.price, locale)} {t("common.currency")}
                        <small>
                          {nightsCount > 0
                            ? t("landing.public.nightTotal")
                              .replace("{nights}", String(nightsCount))
                              .replace("{price}", `${fmt(room.price * nightsCount, locale)} ${t("common.currency")}`)
                            : t("landing.public.nightPrice")}
                        </small>
                      </div>
                      <button
                        className="btn dk"
                        onClick={() => handleOpenBooking(room.id)}
                        disabled={!room.isAvailable}
                      >
                        {t("landing.public.book")}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
                {visibleRooms.length === 0 && (
                  <div className="rooms-empty">
                    <p>{t("landing.public.roomsEmpty")}</p>
                    <span>{t("landing.public.roomsEmptyHint")}</span>
                  </div>
                )}
              </div>
              {isSmallScreen && displayRooms.length > 1 && (
                <button
                  type="button"
                  className="rooms-arrow rooms-arrow-next"
                  aria-label={t("landing.public.nextRooms")}
                  onClick={() => scrollRooms(1)}
                  disabled={!roomScrollState.canNext}
                >
                  <ChevronRight size={20} aria-hidden="true" />
                </button>
              )}
            </div>
            {displayRooms.length > roomPreviewCount && (
              <button
                type="button"
                className="btn dk rooms-more"
                data-reveal
                aria-expanded={showAllRooms}
                onClick={() => setShowAllRooms((show) => !show)}
              >
                {showAllRooms
                  ? t("landing.public.showLess")
                  : t("landing.public.showAllRooms").replace("{n}", String(displayRooms.length))}
              </button>
            )}
          </div>
        </section>

        {/* QULAYLIKLAR SECTION */}
        <section id="qulayliklar" className="facilities-section">
          <div className="wrap">
            <div className="h" data-reveal>
              <h2 className="serif">{t("landing.public.amenities")}</h2>
              <p>{t("landing.public.amenitiesSubtitle")}</p>
            </div>
            <div className="feat">
              <button type="button" className="f" onClick={() => setSelectedFacility("wifi")}>
                <svg viewBox="0 0 24 24">
                  <path d="M5 12.5a10 10 0 0 1 14 0M8 15.5a6 6 0 0 1 8 0M12 19h.01" />
                </svg>
                <h3>{t("landing.public.wifiTitle")}</h3>
                <p>{t("landing.public.wifiDesc")}</p>
              </button>
              <button type="button" className="f" onClick={() => setSelectedFacility("breakfast")}>
                <svg viewBox="0 0 24 24">
                  <path d="M6 3v8M10 3v8M6 7h4M8 11v10M17 3c-2 2-2 6 0 8v10" />
                </svg>
                <h3>{t("landing.public.breakfast")}</h3>
                <p>{t("landing.public.breakfastDesc")}</p>
              </button>
              <button type="button" className="f" onClick={() => setSelectedFacility("transfer")}>
                <svg viewBox="0 0 24 24">
                  <path d="M3 16l2-8h14l2 8M5 16v3M19 16v3M7 12h10" />
                </svg>
                <h3>{t("landing.public.transfer")}</h3>
                <p>{t("landing.public.transferDesc")}</p>
              </button>
              <button type="button" className="f" onClick={() => setSelectedFacility("security")}>
                <svg viewBox="0 0 24 24">
                  <path d="M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z" />
                </svg>
                <h3>{t("landing.public.security")}</h3>
                <p>{t("landing.public.securityDesc")}</p>
              </button>
              <button type="button" className="f" onClick={() => setSelectedFacility("meeting")}>
                <svg viewBox="0 0 24 24">
                  <path d="M4 20h16M6 20V9l6-5 6 5v11M10 20v-5h4v5" />
                </svg>
                <h3>{t("landing.public.meeting")}</h3>
                <p>{t("landing.public.meetingDesc")}</p>
              </button>
              <button type="button" className="f" onClick={() => setSelectedFacility("reception")}>
                <svg viewBox="0 0 24 24">
                  <path d="M12 8v4l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z" />
                </svg>
                <h3>{t("landing.public.receptionTitle")}</h3>
                <p>{t("landing.public.receptionDesc")}</p>
              </button>
              <button type="button" className="f" onClick={() => setSelectedFacility("parking")}>
                <svg viewBox="0 0 24 24">
                  <path d="M5 17h14M7 17V7h10v10M9 21h6" />
                </svg>
                <h3>{t("landing.public.parkingTitle")}</h3>
                <p>{t("landing.public.parkingDesc")}</p>
              </button>
              <button type="button" className="f" onClick={() => setSelectedFacility("spa")}>
                <svg viewBox="0 0 24 24">
                  <path d="M4 14c3-4 5 4 8 0s5 4 8 0M4 8c3-4 5 4 8 0s5 4 8 0" />
                </svg>
                <h3>{t("landing.public.spa")}</h3>
                <p>{t("landing.public.spaDesc")}</p>
              </button>
            </div>
          </div>
        </section>

        {selectedFacility && (
          <div
            className="ov facility-overlay"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedFacility(null);
            }}
          >
            <div className="md facility-dialog" role="dialog" aria-modal="true" aria-labelledby="facility-title">
              <button className="x" aria-label={t("landing.public.facilityClose")} onClick={() => setSelectedFacility(null)}>
                ✕
              </button>
              <h3 id="facility-title">{t(FACILITY_TRANSLATION_KEYS[selectedFacility].titleKey)}</h3>
              <p className="mm">{t(FACILITY_TRANSLATION_KEYS[selectedFacility].descriptionKey)}</p>
              <ul className="facility-detail-list">
                {FACILITY_TRANSLATION_KEYS[selectedFacility].itemKeys.map((key) => (
                  <li key={key}>{t(key)}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        <section id="sharhlar">
          <div className="wrap">
            <div className="h" data-reveal>
              <h2 className="serif">{t("landing.public.reviewsTitle")}</h2>
              <p>{t("landing.public.sampleReviews")}</p>
              <p className="review-swipe-hint">{t("landing.public.swipeReviews")}</p>
            </div>
            <div
              className="rev"
              role="region"
              aria-label={t("landing.public.reviewsAria")}
              tabIndex={0}
            >
              {SAMPLE_REVIEWS.map((review, index) => (
                <article className="rv" key={review.id} data-reveal>
                  <div className="st" role="img" aria-label={t("landing.public.starRating").replace("{n}", String(review.rating))}>
                    {"★".repeat(review.rating)}
                  </div>
                  <p>{t(review.textKey)}</p>
                  <div className="who">
                    <i className={`review-avatar review-avatar-${index % 4}`} aria-hidden="true">
                      {review.name.trim().charAt(0).toUpperCase() || "?"}
                    </i>
                    <div>
                      {review.name}
                      <span>{t(review.contextKey)}</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* MANZIL SECTION */}
        <section id="manzil" style={{ paddingTop: 0 }}>
          <div className="wrap">
            <div className="h" data-reveal>
              <h2 className="serif">{t("landing.public.locationTitle")}</h2>
              <p>{t("landing.public.locationSubtitle")}</p>
            </div>
            <div className="loc">
              <div className="card" data-reveal>
                <h3>Origin Hotel</h3>
                <div className="li">
                  <svg viewBox="0 0 24 24">
                    <path d="M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" />
                  </svg>
                  <div>
                    {t("landing.public.streetAddress")}
                    <span>{t("landing.public.distance")}</span>
                  </div>
                </div>
                <div className="li">
                  <svg viewBox="0 0 24 24">
                    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />
                  </svg>
                  <div>
                    <a href="tel:+998712000000">+998 71 200 00 00</a>
                    <span>{t("landing.public.openDaily")}</span>
                  </div>
                </div>
                <div className="li">
                  <svg viewBox="0 0 24 24">
                    <path d="M4 6h16v12H4zM4 7l8 6 8-6" />
                  </svg>
                  <div>
                    info@originhotel.uz
                    <span>{t("landing.public.replyWithinDay")}</span>
                  </div>
                </div>
                <div className="li">
                  <svg viewBox="0 0 24 24">
                    <path d="M12 8v4l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z" />
                  </svg>
                  <div>
                    {t("landing.public.checkinCheckout")}
                    <span>{t("landing.public.earlyCheckin")}</span>
                  </div>
                </div>
              </div>
              <div className="map" data-reveal>
                <div className="map-wrapper relative w-full h-full border-0">
                  <iframe
                    title={t("landing.public.mapTitle")}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    src="https://www.openstreetmap.org/export/embed.html?bbox=65.7915%2C38.8415%2C65.8002%2C38.8470&amp;layer=mapnik&amp;marker=38.8442376%2C65.7958525"
                    className={`absolute inset-0 h-full w-full border-0 ${isMapActive ? '' : 'pointer-events-none'}`}
                    aria-label={t("landing.public.mapAria")}
                  />
                  <div className="map-label">
                  <i aria-hidden="true" />
                  <span>
                    <b>Origin Hotel</b>
                    <small>{t("landing.public.cityCenter")}</small>
                  </span>
                </div>
                <a
                  className="btn dk mb"
                  href="https://www.google.com/maps/place/Origin+Hotel/@38.8442221,65.7958732,19.38z/data=!4m6!3m5!1s0x3f4ea7000943d029:0xb6072f27825eea07!8m2!3d38.8442376!4d65.7958525!16s%2Fg%2F11zwqnh0w1"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t("landing.public.openGoogleMaps")}
                >
                  {t("landing.public.openMap")}
                </a>
                {isMapActive && (
                  <button
                    onClick={toggleMap}
                    className="absolute right-4 top-4 rounded-full bg-white/90 backdrop-blur p-2 text-slate-600 dark:bg-slate-800 dark:text-white hover:bg-gray-200 dark:hover:bg-slate-700 transition-all"
                    aria-label={t("location.mapCloseAria")}
                  >
                    {t("location.mapActiveBtn")}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="landing-footer">
        <div className="wrap">
          <div className="fg">
            <div>
              <a className="logo" href="#top" style={{ display: "flex", color: "#fff", padding: 0 }}>
                <i aria-hidden="true"><Hotel size={20} /></i>
                <span>Origin Hotel</span>
              </a>
              <p>
                {t("landing.public.footerAbout")}
              </p>
            </div>
            <div>
              <h4>{t("landing.public.pages")}</h4>
              <a href="#xonalar">{t("nav.rooms")}</a>
              <a href="#qulayliklar">{t("landing.public.amenities")}</a>
              <a href="#sharhlar">{t("nav.reviews")}</a>
              <a href="#manzil">{t("landing.public.address")}</a>
              <Link to="/login" style={{ opacity: 0.75 }}>{t("landing.public.adminPanel")}</Link>
            </div>
            <div>
              <h4>{t("landing.public.hours")}</h4>
              <span>{t("landing.public.frontDesk")}</span>
              <span>{t("landing.public.arrival")}</span>
              <span>{t("landing.public.departure")}</span>
              <span>{t("landing.public.breakfastHours")}</span>
            </div>
            <div>
              <h4>{t("landing.public.contact")}</h4>
              <a href="tel:+998712000000">+998 71 200 00 00</a>
              <a href="mailto:info@originhotel.uz">info@originhotel.uz</a>
              <span>{t("landing.public.streetAddress")}</span>
            </div>
          </div>
          <div className="fb">
            <span>{t("landing.public.rights")}</span>
            <Link to="/login" style={{ color: "inherit", opacity: 0.65, textDecoration: "none", fontSize: "13px" }}>
              {t("landing.public.staffSystem")}
            </Link>
            <span>{t("landing.public.country")}</span>
          </div>
        </div>
      </footer>

      {detailsRoom && (
        <div
          className="ov room-details-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) handleCloseRoomDetails();
          }}
        >
          <div
            className="md room-details-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="room-details-title"
          >
            <button className="x" aria-label={t("landing.public.close")} onClick={handleCloseRoomDetails}>
              ✕
            </button>
            {detailsRoom.imageUrl ? (
              <img
                className="room-details-image"
                src={detailsRoom.imageUrl}
                alt={t("landing.public.roomAlt").replace("{number}", detailsRoom.roomNumber).replace("{type}", detailsRoom.name)}
              />
            ) : (
              <div
                className="room-details-placeholder"
                style={{
                  background: `linear-gradient(135deg, ${detailsRoom.colorA}, ${detailsRoom.colorB})`,
                }}
              >
                {detailsRoom.roomNumber} · {detailsRoom.name}
              </div>
            )}
            <h2 id="room-details-title">{t("landing.public.roomDetails").replace("{number}", detailsRoom.roomNumber).replace("{type}", detailsRoom.name)}</h2>
            <p className="room-details-description">{detailsRoom.desc}</p>
            <div className="chips room-details-chips">
              {detailsRoom.chips.map((chip) => (
                <span key={chip}>{chip}</span>
              ))}
            </div>
            <h3>{t("landing.public.amenities")}</h3>
            <ul className="room-amenities">
              {detailsRoom.amenities.map((amenity) => (
                <li key={amenity}>{amenity}</li>
              ))}
            </ul>
            <div className="room-details-footer">
              <strong>{fmt(detailsRoom.price, locale)} {t("common.currency")} <span>/ {t("landing.public.nightPrice")}</span></strong>
              <button
                className="btn dk"
                onClick={() => {
                  handleCloseRoomDetails();
                  handleOpenBooking(detailsRoom.id);
                }}
                disabled={!detailsRoom.isAvailable}
              >
                {t("landing.public.book")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL (BAND QILISH / BOOKING) */}
      {modalOpen && selectedRoom && (
        <div
          className="ov"
          onClick={(e) => {
            if (e.target === e.currentTarget) handleCloseModal();
          }}
        >
          <div className="md" role="dialog" aria-modal="true" aria-labelledby="mt">
            <button className="x" aria-label={t("landing.public.close")} onClick={handleCloseModal}>
              ✕
            </button>

            <div className="stp" id="stp">
              <span className={modalStep === 0 ? "on" : ""}>{t("landing.public.bookingSteps")}</span>
              <span className={modalStep === 1 ? "on" : ""}>{t("landing.public.confirmation")}</span>
            </div>

            {/* STEP 0: XULOSA */}
            {modalStep === 0 && (
              <div>
                <div>
                  <h3 id="mt">{selectedRoom.roomNumber} · {selectedRoom.name} {t('landing.roomSuffix')}</h3>
                  <div className="sm booking-summary-edit">
                    <div>
                      <label htmlFor="modal-checkin">{t("landing.public.arrivalShort")}</label>
                      <input
                        id="modal-checkin"
                        type="date"
                        min={todayIso}
                        value={checkIn}
                        onChange={(event) => setCheckIn(event.target.value)}
                      />
                    </div>
                    <div>
                      <label htmlFor="modal-checkout">{t("landing.public.checkout")}</label>
                      <input
                        id="modal-checkout"
                        type="date"
                        min={checkIn || todayIso}
                        value={checkOut}
                        onChange={(event) => setCheckOut(event.target.value)}
                      />
                    </div>
                    <div>
                      <label htmlFor="modal-guests">{t("landing.quick.guests")}</label>
                      <select
                        id="modal-guests"
                        value={guests}
                        onChange={(event) => setGuests(event.target.value)}
                      >
                        <option value="1 kishi">{t("landing.public.oneGuest")}</option>
                        <option value="2 kishi">{t("landing.public.twoGuests")}</option>
                        <option value="3 kishi">{t("landing.public.threeGuests")}</option>
                        <option value="4 kishi">{t("landing.public.fourGuests")}</option>
                      </select>
                    </div>
                  </div>

                  {nightsCount <= 0 && (
                    <p className="err" role="alert">
                      {t("landing.public.invalidDates")}
                    </p>
                  )}

                  <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        handleConfirmBooking();
                      }}
                    >
                      <h4>{t("landing.public.extraServices")}</h4>
                      {EXTRAS.map((extra) => (
                        <label key={extra.k} className="ex">
                          <input
                            type="checkbox"
                            checked={!!selectedExtras[extra.k]}
                            onChange={(e) =>
                              setSelectedExtras((prev) => ({
                                ...prev,
                                [extra.k]: e.target.checked,
                              }))
                            }
                          />
                          <div>
                            {t(extra.k === "b" ? "landing.extra.breakfast" : extra.k === "t" ? "landing.extra.transfer" : "landing.extra.lateCheckout")}
                            <span>{extra.k === "b" ? t("landing.public.breakfastEveryNight") : t("landing.public.oneTime")}</span>
                          </div>
                          <b>+{fmt(extra.price, locale)} {t("common.currency")}</b>
                        </label>
                      ))}

                      <div className="fld">
                        <label htmlFor="bn">{t("landing.public.fullName")} *</label>
                        <input
                          id="bn"
                          value={guestName}
                          onChange={(e) => setGuestName(e.target.value)}
                          placeholder={t("landing.public.exampleName")}
                          autoComplete="name"
                          required
                        />
                      </div>
                      <div className="fld">
                        <label htmlFor="bp">{t("landing.public.contactPhone")} *</label>
                        <input
                          id="bp"
                          type="tel"
                          value={guestPhone}
                          onChange={handleGuestPhoneChange}
                          placeholder="+998 90 123 45 67"
                          autoComplete="tel"
                          required
                        />
                      </div>
                      <div className="fld">
                        <label htmlFor="bpass">{t("landing.public.passport")} *</label>
                        <input
                          id="bpass"
                          value={guestPassport}
                          onChange={handlePassportChange}
                          placeholder={t("landing.public.examplePassport")}
                          maxLength={10}
                          style={{ textTransform: "uppercase", letterSpacing: "1px", fontWeight: 600 }}
                          required
                        />
                      </div>
                      <div className="fld">
                        <label htmlFor="baddr">{t("landing.public.homeAddress")} *</label>
                        <input
                          id="baddr"
                          value={guestAddress}
                          onChange={(e) => setGuestAddress(e.target.value)}
                          placeholder={t("landing.public.exampleAddress")}
                          required
                        />
                      </div>
                      <label>{t("landing.public.paymentMethod")}</label>
                      <div className="pay">
                        <button
                          type="button"
                          className={payMethod === "hotel" ? "on" : ""}
                          onClick={() => setPayMethod("hotel")}
                        >
                          {t("landing.public.payAtHotel")}
                        </button>
                        <button
                          type="button"
                          className={payMethod === "card" ? "on" : ""}
                          onClick={() => setPayMethod("card")}
                        >
                          {t("landing.public.payByCard")}
                        </button>
                      </div>

                      {formError && (
                        <p className="err" role="alert">
                          {formError}
                        </p>
                      )}

                      <div className="tt" style={{ marginTop: 0 }}>
                        <span>
                          {nightsCount} × {fmt(selectedRoom.price, locale)} {t("common.currency")} + {t("landing.public.services")}
                        </span>
                        <b>{fmt(calculateTotal, locale)} {t("common.currency")}</b>
                      </div>

                      <button className="btn dk w" type="submit" disabled={nightsCount <= 0 || bookingLoading}>
                        {bookingLoading ? t("landing.public.confirming") : t("landing.public.confirmBooking")}
                      </button>
                    </form>
                </div>
              </div>
            )}

            {/* STEP 1: TASDIQ */}
            {modalStep === 1 && (
              <div>
                <div className="okc">
                  <svg viewBox="0 0 24 24">
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                </div>
                <h3 id="mt">{t("landing.public.bookingAccepted")}</h3>
                <p className="mm" style={{ marginTop: -6 }}>
                  {t("landing.public.bookingNumber")} <span className="code">{bookingCode}</span>
                </p>

                <div className="rw">
                  <span>{t("dashboard.room")}</span>
                  <b>{selectedRoom.roomNumber} · {selectedRoom.name}</b>
                </div>
                <div className="rw">
                  <span>{t("landing.public.dates")}</span>
                  <b>
                    {formatDateDisplay(checkIn, locale)} — {formatDateDisplay(checkOut, locale)}
                  </b>
                </div>
                <div className="rw">
                  <span>{t("landing.public.payment")}</span>
                  <b>{payMethod === "card" ? t("landing.public.cardPaymentInfo") : t("landing.public.hotelPayment")}</b>
                </div>
                <div className="rw">
                  <span>{t("landing.public.total")}</span>
                  <b>{fmt(calculateTotal, locale)} {t("common.currency")}</b>
                </div>

                <div className="adm">
                  <i>
                    {guestName
                      .trim()
                      .split(" ")
                      .map((w) => w[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase() || "OK"}
                  </i>
                  <div>
                    <b>{guestName.trim()}</b>
                    <span>
                      {selectedRoom.roomNumber} · {selectedRoom.name} · {nightsCount} · {t("landing.public.bookingSent")}
                    </span>
                  </div>
                  <span className="pill">{t("landing.public.pending")}</span>
                </div>

                <p className="mm" style={{ fontSize: 14 }}>
                  {t("landing.public.adminWillCall").replace("{phone}", guestPhone)}
                </p>

                <button className="btn dk w" onClick={handleCloseModal}>
                  {t("landing.public.close")}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* AUTH REQUIRED MODAL (Tizimga kirish talab qilinadigan premium popup) */}
      <AuthRequiredModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onLogin={handleAuthModalLogin}
        onRegister={handleAuthModalRegister}
        pendingBooking={
          pendingTargetRoom
            ? {
                roomId: pendingTargetRoom.id,
                roomName: `#${pendingTargetRoom.roomNumber} · ${pendingTargetRoom.name}`,
                checkIn,
                checkOut,
                guests,
              }
            : BookingStateService.getPendingBooking()
        }
      />
    </div>
  );
}
