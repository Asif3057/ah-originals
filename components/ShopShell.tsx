import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { CartProvider } from "@/components/CartContext";
import { WishlistProvider } from "@/components/WishlistContext";
import AnnouncementBar from "@/components/AnnouncementBar";
import WhatsAppButton from "@/components/WhatsAppButton";
import CartDrawer from "@/components/cart/CartDrawer";

// The storefront frame: announcement bar, header, page, footer, WhatsApp
// button and cart drawer. Used by every shop page (app/(shop)/layout.tsx)
// and the 404 page. The admin panel has its own frame.
export default function ShopShell({ children }: { children: React.ReactNode }) {
  return (
    <CartProvider>
      <WishlistProvider>
        <AnnouncementBar />
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
        <WhatsAppButton />
        <CartDrawer />
      </WishlistProvider>
    </CartProvider>
  );
}
