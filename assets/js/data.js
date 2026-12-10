'use strict';

// ============================================================
// PENGATURAN TOKO & DAFTAR MENU REN'S GABIN BAR (VERSI STATIS)
// Ubah harga, deskripsi, atau tambah varian rasa di bawah ini.
// ============================================================
window.STORE_BOOTSTRAP = {
  storeConfig: {
    storeName: "Ren's Gabin Bar",
    waNumber: '6285772389971', // Wajib awali 62 tanpa tanda + atau spasi
    maxQtyPerItem: 50,
    waTemplate:
      "Halo *{storeName}*! 🩷\n" +
      "{orderCodeLine}" +
      "Saya ingin memesan Gabin Bar dengan rincian berikut:\n\n" +
      "*PESANAN:*\n{items}\n" +
      "*Total Item:* {totalItems} pcs\n" +
      "*Estimasi Total:* {totalPrice}{ongkirNote}\n\n" +
      "*DATA PEMESAN:*\n" +
      "• Nama: {name}\n" +
      "• Metode: {method}\n" +
      "{addressLine}{notesLine}\n" +
      "Mohon info ketersediaan stok & total pembayarannya ya kak. Terima kasih! 🙏"
  },
  products: [
    {
      id: 'rich-chocolate',
      name: 'Rich Chocolate',
      price: 11000,
      category: ['creamy', 'bestseller'],
      badge: 'Best Seller',
      badgeColor: 'badge-brown',
      desc: 'Cream cokelat pekat nan lembut bertabur choco chips melimpah.',
      image: 'assets/rich-chocolate.jpg',
      fallbackBg: '6F4E37'
    },
    {
      id: 'vanilla-strawberry',
      name: 'Vanilla Strawberry',
      price: 11000,
      category: ['fruity', 'bestseller'],
      badge: 'Favorit',
      badgeColor: 'badge-pink',
      desc: 'Perpaduan cream vanilla manis dengan selai & potongan stroberi segar.',
      image: 'assets/vanilla-strawberry.jpg',
      fallbackBg: 'F43F7A'
    },
    {
      id: 'cheese-regal',
      name: 'Cheese Regal',
      price: 13000,
      category: ['creamy', 'bestseller'],
      badge: 'Premium',
      badgeColor: 'badge-amber',
      desc: 'Cream keju gurih-manis berpadu remahan biskuit Marie Regal renyah.',
      image: 'assets/cheese-regal.jpg',
      fallbackBg: 'D97706'
    },
    {
      id: 'cookies-cream',
      name: 'Cookies and Cream',
      price: 11000,
      category: ['creamy', 'bestseller'],
      badge: 'Best Seller',
      badgeColor: 'badge-dark',
      desc: 'Cream vanilla susu lembut dipenuhi potongan biskuit cokelat hitam.',
      image: 'assets/cookies-cream.jpg',
      fallbackBg: '374151'
    },
    {
      id: 'matcha',
      name: 'Matcha',
      price: 11000,
      category: ['creamy'],
      badge: 'Authentic',
      badgeColor: 'badge-green',
      desc: 'Aroma teh hijau Jepang yang wangi, creamy, dengan manis yang pas.',
      image: 'assets/matcha.jpg',
      fallbackBg: '65A30D'
    },
    {
      id: 'taro',
      name: 'Taro',
      price: 11000,
      category: ['creamy'],
      badge: 'Sweet',
      badgeColor: 'badge-purple',
      desc: 'Cream talas ungu lembut dengan wangi khas yang menenangkan.',
      image: 'assets/taro.jpg',
      fallbackBg: '9333EA'
    },
    {
      id: 'duren',
      name: 'Duren (Durian)',
      price: 13000,
      category: ['fruity'],
      badge: 'New Special',
      badgeColor: 'badge-yellow',
      desc: 'Cream durian legit dengan aroma kuat dan rasa asli raja buah.',
      image: 'assets/duren.jpg',
      fallbackBg: 'EAB308'
    },
    {
      id: 'vanilla-mango',
      name: 'Vanilla Mango',
      price: 12000,
      category: ['fruity'],
      badge: 'New Fresh',
      badgeColor: 'badge-orange',
      desc: 'Cream vanilla segar dengan swirl saus & potongan mangga manis.',
      image: 'assets/vanilla-mango.jpg',
      fallbackBg: 'F97316'
    }
  ]
};
