/* Los datos guardan emojis (formato compartido con el MCP); la interfaz los muestra como iconos de Lucide. */
import {
  Check, Plus, Target, ArrowRight, Folder, ArrowDownLeft, ShoppingBag, X, ArrowLeftRight, Handshake, ReceiptText, Pin, Search,
  UserRound, Landmark, Banknote, House, Users, ChartColumn, Calendar, PartyPopper, Cloud, CircleCheck, HandHeart, ShieldCheck,
  TrendingUp, Bot, Gamepad2, Gift, Sparkles, CalendarDays, ArrowUp, Download, Tag, User, MessageCircle, Blocks, BriefcaseBusiness,
  Popcorn, Soup, Bus, Smartphone, Scissors, Hammer, Bug, Pizza, Settings, Pencil, Wallet, Sprout, Medal, Save, Upload, SendHorizontal,
  Car, Plane, GraduationCap, Laptop, PiggyBank, Gem, Hospital, Ellipsis, ArrowLeft, Phone, TriangleAlert, List, Circle,
  ArrowUpRight, ClipboardCheck,
} from 'lucide-react';

export const EMO = {
  '✓': Check, '＋': Plus, '🎯': Target, '→': ArrowRight, '📁': Folder, '💸': ArrowDownLeft, '🛒': ShoppingBag, '✕': X, '⇄': ArrowLeftRight,
  '🤝': Handshake, '🧾': ReceiptText, '📌': Pin, '🔍': Search, '👩': UserRound, '🏦': Landmark, '💵': Banknote, '🏠': House, '👥': Users,
  '📊': ChartColumn, '📅': Calendar, '🎉': PartyPopper, '☁️': Cloud, '☁': Cloud, '✅': CircleCheck, '🙏': HandHeart, '🛡️': ShieldCheck, '🛡': ShieldCheck,
  '📈': TrendingUp, '🤖': Bot, '🎮': Gamepad2, '🎁': Gift, '✨': Sparkles, '🗓️': CalendarDays, '🗓': CalendarDays, '↑': ArrowUp, '⬇': Download,
  '🏷️': Tag, '🏷': Tag, '👤': User, '💬': MessageCircle, '🧱': Blocks, '🧰': BriefcaseBusiness, '🎈': Popcorn, '🍲': Soup, '🚌': Bus,
  '📱': Smartphone, '💈': Scissors, '🛠️': Hammer, '🛠': Hammer, '🐜': Bug, '🍕': Pizza, '⚙️': Settings, '⚙': Settings, '✏️': Pencil, '✏': Pencil,
  '💰': Wallet, '🌱': Sprout, '🥇': Medal, '🥈': Medal, '🥉': Medal, '💾': Save, '⬆': Upload, '➤': SendHorizontal, '🚗': Car, '✈️': Plane, '✈': Plane,
  '🎓': GraduationCap, '💻': Laptop, '🐷': PiggyBank, '💍': Gem, '🏥': Hospital, '⋯': Ellipsis, '←': ArrowLeft, '📞': Phone, '⚠️': TriangleAlert, '⚠': TriangleAlert,
  '☰': List, '↗': ArrowUpRight, '↙': ArrowDownLeft, '🧩': ClipboardCheck,
};

/** Ícono a partir del emoji guardado en los datos */
export function Ico({ e, size, className, strokeWidth = 1.7 }) {
  const C = EMO[e] || EMO[String(e || '').replace('️', '')] || Circle;
  return <C className={className} size={size} strokeWidth={strokeWidth} aria-hidden="true" />;
}

/** emojis que se pueden elegir como ícono de una cuenta */
export const ACCOUNT_ICONS = ['🏦', '💵', '🎯', '🙏', '🛡️', '📈', '🧾', '🏠', '🚗', '✈️', '🎓', '💻', '🎁', '🐷', '💍', '📁', '🏥', '🎮'];
