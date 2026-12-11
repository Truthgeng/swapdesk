// Phones that change hands most in Nigerian gadget shops.
// Specs are the common Nigerian variant. batteryMah is null where the maker
// does not publish a figure.

export type Biometric = "face" | "fingerprint";

export type PhoneModel = {
  id: string;
  brand: "Apple" | "Samsung" | "Tecno" | "Infinix" | "Xiaomi" | "Google";
  name: string;
  year: number;
  display: string; // size and panel
  chip: string;
  mainCameraMp: number;
  lenses: number; // rear cameras
  batteryMah: number | null;
  ramGb: number;
  storages: number[]; // GB
  fiveG: boolean;
  biometric: Biometric;
};

const p = (m: PhoneModel) => m;

export const PHONES: PhoneModel[] = [
  // Apple
  p({ id: "iphone-xr", brand: "Apple", name: "iPhone XR", year: 2018, display: '6.1" LCD', chip: "A12 Bionic", mainCameraMp: 12, lenses: 1, batteryMah: 2942, ramGb: 3, storages: [64, 128, 256], fiveG: false, biometric: "face" }),
  p({ id: "iphone-xs-max", brand: "Apple", name: "iPhone XS Max", year: 2018, display: '6.5" OLED', chip: "A12 Bionic", mainCameraMp: 12, lenses: 2, batteryMah: 3174, ramGb: 4, storages: [64, 256, 512], fiveG: false, biometric: "face" }),
  p({ id: "iphone-11", brand: "Apple", name: "iPhone 11", year: 2019, display: '6.1" LCD', chip: "A13 Bionic", mainCameraMp: 12, lenses: 2, batteryMah: 3110, ramGb: 4, storages: [64, 128, 256], fiveG: false, biometric: "face" }),
  p({ id: "iphone-11-pro", brand: "Apple", name: "iPhone 11 Pro", year: 2019, display: '5.8" OLED', chip: "A13 Bionic", mainCameraMp: 12, lenses: 3, batteryMah: 3046, ramGb: 4, storages: [64, 256, 512], fiveG: false, biometric: "face" }),
  p({ id: "iphone-11-pro-max", brand: "Apple", name: "iPhone 11 Pro Max", year: 2019, display: '6.5" OLED', chip: "A13 Bionic", mainCameraMp: 12, lenses: 3, batteryMah: 3969, ramGb: 4, storages: [64, 256, 512], fiveG: false, biometric: "face" }),
  p({ id: "iphone-12", brand: "Apple", name: "iPhone 12", year: 2020, display: '6.1" OLED', chip: "A14 Bionic", mainCameraMp: 12, lenses: 2, batteryMah: 2815, ramGb: 4, storages: [64, 128, 256], fiveG: true, biometric: "face" }),
  p({ id: "iphone-12-pro", brand: "Apple", name: "iPhone 12 Pro", year: 2020, display: '6.1" OLED', chip: "A14 Bionic", mainCameraMp: 12, lenses: 3, batteryMah: 2815, ramGb: 6, storages: [128, 256, 512], fiveG: true, biometric: "face" }),
  p({ id: "iphone-12-pro-max", brand: "Apple", name: "iPhone 12 Pro Max", year: 2020, display: '6.7" OLED', chip: "A14 Bionic", mainCameraMp: 12, lenses: 3, batteryMah: 3687, ramGb: 6, storages: [128, 256, 512], fiveG: true, biometric: "face" }),
  p({ id: "iphone-13", brand: "Apple", name: "iPhone 13", year: 2021, display: '6.1" OLED', chip: "A15 Bionic", mainCameraMp: 12, lenses: 2, batteryMah: 3240, ramGb: 4, storages: [128, 256, 512], fiveG: true, biometric: "face" }),
  p({ id: "iphone-13-pro", brand: "Apple", name: "iPhone 13 Pro", year: 2021, display: '6.1" OLED 120Hz', chip: "A15 Bionic", mainCameraMp: 12, lenses: 3, batteryMah: 3095, ramGb: 6, storages: [128, 256, 512, 1024], fiveG: true, biometric: "face" }),
  p({ id: "iphone-13-pro-max", brand: "Apple", name: "iPhone 13 Pro Max", year: 2021, display: '6.7" OLED 120Hz', chip: "A15 Bionic", mainCameraMp: 12, lenses: 3, batteryMah: 4352, ramGb: 6, storages: [128, 256, 512, 1024], fiveG: true, biometric: "face" }),
  p({ id: "iphone-14", brand: "Apple", name: "iPhone 14", year: 2022, display: '6.1" OLED', chip: "A15 Bionic", mainCameraMp: 12, lenses: 2, batteryMah: 3279, ramGb: 6, storages: [128, 256, 512], fiveG: true, biometric: "face" }),
  p({ id: "iphone-14-plus", brand: "Apple", name: "iPhone 14 Plus", year: 2022, display: '6.7" OLED', chip: "A15 Bionic", mainCameraMp: 12, lenses: 2, batteryMah: 4325, ramGb: 6, storages: [128, 256, 512], fiveG: true, biometric: "face" }),
  p({ id: "iphone-14-pro", brand: "Apple", name: "iPhone 14 Pro", year: 2022, display: '6.1" OLED 120Hz', chip: "A16 Bionic", mainCameraMp: 48, lenses: 3, batteryMah: 3200, ramGb: 6, storages: [128, 256, 512, 1024], fiveG: true, biometric: "face" }),
  p({ id: "iphone-14-pro-max", brand: "Apple", name: "iPhone 14 Pro Max", year: 2022, display: '6.7" OLED 120Hz', chip: "A16 Bionic", mainCameraMp: 48, lenses: 3, batteryMah: 4323, ramGb: 6, storages: [128, 256, 512, 1024], fiveG: true, biometric: "face" }),
  p({ id: "iphone-15", brand: "Apple", name: "iPhone 15", year: 2023, display: '6.1" OLED', chip: "A16 Bionic", mainCameraMp: 48, lenses: 2, batteryMah: 3349, ramGb: 6, storages: [128, 256, 512], fiveG: true, biometric: "face" }),
  p({ id: "iphone-15-plus", brand: "Apple", name: "iPhone 15 Plus", year: 2023, display: '6.7" OLED', chip: "A16 Bionic", mainCameraMp: 48, lenses: 2, batteryMah: 4383, ramGb: 6, storages: [128, 256, 512], fiveG: true, biometric: "face" }),
  p({ id: "iphone-15-pro", brand: "Apple", name: "iPhone 15 Pro", year: 2023, display: '6.1" OLED 120Hz', chip: "A17 Pro", mainCameraMp: 48, lenses: 3, batteryMah: 3274, ramGb: 8, storages: [128, 256, 512, 1024], fiveG: true, biometric: "face" }),
  p({ id: "iphone-15-pro-max", brand: "Apple", name: "iPhone 15 Pro Max", year: 2023, display: '6.7" OLED 120Hz', chip: "A17 Pro", mainCameraMp: 48, lenses: 3, batteryMah: 4441, ramGb: 8, storages: [256, 512, 1024], fiveG: true, biometric: "face" }),
  p({ id: "iphone-16", brand: "Apple", name: "iPhone 16", year: 2024, display: '6.1" OLED', chip: "A18", mainCameraMp: 48, lenses: 2, batteryMah: 3561, ramGb: 8, storages: [128, 256, 512], fiveG: true, biometric: "face" }),
  p({ id: "iphone-16-plus", brand: "Apple", name: "iPhone 16 Plus", year: 2024, display: '6.7" OLED', chip: "A18", mainCameraMp: 48, lenses: 2, batteryMah: 4674, ramGb: 8, storages: [128, 256, 512], fiveG: true, biometric: "face" }),
  p({ id: "iphone-16-pro", brand: "Apple", name: "iPhone 16 Pro", year: 2024, display: '6.3" OLED 120Hz', chip: "A18 Pro", mainCameraMp: 48, lenses: 3, batteryMah: 3582, ramGb: 8, storages: [128, 256, 512, 1024], fiveG: true, biometric: "face" }),
  p({ id: "iphone-16-pro-max", brand: "Apple", name: "iPhone 16 Pro Max", year: 2024, display: '6.9" OLED 120Hz', chip: "A18 Pro", mainCameraMp: 48, lenses: 3, batteryMah: 4685, ramGb: 8, storages: [256, 512, 1024], fiveG: true, biometric: "face" }),
  p({ id: "iphone-17", brand: "Apple", name: "iPhone 17", year: 2025, display: '6.3" OLED 120Hz', chip: "A19", mainCameraMp: 48, lenses: 2, batteryMah: null, ramGb: 8, storages: [256, 512], fiveG: true, biometric: "face" }),
  p({ id: "iphone-17-pro-max", brand: "Apple", name: "iPhone 17 Pro Max", year: 2025, display: '6.9" OLED 120Hz', chip: "A19 Pro", mainCameraMp: 48, lenses: 3, batteryMah: null, ramGb: 12, storages: [256, 512, 1024, 2048], fiveG: true, biometric: "face" }),

  // Samsung
  p({ id: "galaxy-s21-ultra", brand: "Samsung", name: "Galaxy S21 Ultra", year: 2021, display: '6.8" AMOLED 120Hz', chip: "Exynos 2100", mainCameraMp: 108, lenses: 4, batteryMah: 5000, ramGb: 12, storages: [128, 256, 512], fiveG: true, biometric: "fingerprint" }),
  p({ id: "galaxy-s22-ultra", brand: "Samsung", name: "Galaxy S22 Ultra", year: 2022, display: '6.8" AMOLED 120Hz', chip: "Exynos 2200", mainCameraMp: 108, lenses: 4, batteryMah: 5000, ramGb: 12, storages: [128, 256, 512], fiveG: true, biometric: "fingerprint" }),
  p({ id: "galaxy-s23", brand: "Samsung", name: "Galaxy S23", year: 2023, display: '6.1" AMOLED 120Hz', chip: "Snapdragon 8 Gen 2", mainCameraMp: 50, lenses: 3, batteryMah: 3900, ramGb: 8, storages: [128, 256], fiveG: true, biometric: "fingerprint" }),
  p({ id: "galaxy-s23-ultra", brand: "Samsung", name: "Galaxy S23 Ultra", year: 2023, display: '6.8" AMOLED 120Hz', chip: "Snapdragon 8 Gen 2", mainCameraMp: 200, lenses: 4, batteryMah: 5000, ramGb: 12, storages: [256, 512, 1024], fiveG: true, biometric: "fingerprint" }),
  p({ id: "galaxy-s24", brand: "Samsung", name: "Galaxy S24", year: 2024, display: '6.2" AMOLED 120Hz', chip: "Exynos 2400", mainCameraMp: 50, lenses: 3, batteryMah: 4000, ramGb: 8, storages: [128, 256, 512], fiveG: true, biometric: "fingerprint" }),
  p({ id: "galaxy-s24-ultra", brand: "Samsung", name: "Galaxy S24 Ultra", year: 2024, display: '6.8" AMOLED 120Hz', chip: "Snapdragon 8 Gen 3", mainCameraMp: 200, lenses: 4, batteryMah: 5000, ramGb: 12, storages: [256, 512, 1024], fiveG: true, biometric: "fingerprint" }),
  p({ id: "galaxy-s25-ultra", brand: "Samsung", name: "Galaxy S25 Ultra", year: 2025, display: '6.9" AMOLED 120Hz', chip: "Snapdragon 8 Elite", mainCameraMp: 200, lenses: 4, batteryMah: 5000, ramGb: 12, storages: [256, 512, 1024], fiveG: true, biometric: "fingerprint" }),
  p({ id: "galaxy-z-flip5", brand: "Samsung", name: "Galaxy Z Flip5", year: 2023, display: '6.7" foldable AMOLED', chip: "Snapdragon 8 Gen 2", mainCameraMp: 12, lenses: 2, batteryMah: 3700, ramGb: 8, storages: [256, 512], fiveG: true, biometric: "fingerprint" }),
  p({ id: "galaxy-z-fold5", brand: "Samsung", name: "Galaxy Z Fold5", year: 2023, display: '7.6" foldable AMOLED', chip: "Snapdragon 8 Gen 2", mainCameraMp: 50, lenses: 3, batteryMah: 4400, ramGb: 12, storages: [256, 512, 1024], fiveG: true, biometric: "fingerprint" }),
  p({ id: "galaxy-a15", brand: "Samsung", name: "Galaxy A15", year: 2023, display: '6.5" AMOLED 90Hz', chip: "Helio G99", mainCameraMp: 50, lenses: 3, batteryMah: 5000, ramGb: 6, storages: [128, 256], fiveG: false, biometric: "fingerprint" }),
  p({ id: "galaxy-a25", brand: "Samsung", name: "Galaxy A25 5G", year: 2023, display: '6.5" AMOLED 120Hz', chip: "Exynos 1280", mainCameraMp: 50, lenses: 3, batteryMah: 5000, ramGb: 8, storages: [128, 256], fiveG: true, biometric: "fingerprint" }),
  p({ id: "galaxy-a35", brand: "Samsung", name: "Galaxy A35 5G", year: 2024, display: '6.6" AMOLED 120Hz', chip: "Exynos 1380", mainCameraMp: 50, lenses: 3, batteryMah: 5000, ramGb: 8, storages: [128, 256], fiveG: true, biometric: "fingerprint" }),
  p({ id: "galaxy-a55", brand: "Samsung", name: "Galaxy A55 5G", year: 2024, display: '6.6" AMOLED 120Hz', chip: "Exynos 1480", mainCameraMp: 50, lenses: 3, batteryMah: 5000, ramGb: 8, storages: [128, 256], fiveG: true, biometric: "fingerprint" }),

  // Tecno
  p({ id: "tecno-spark-20-pro", brand: "Tecno", name: "Spark 20 Pro", year: 2023, display: '6.78" LCD 120Hz', chip: "Helio G99", mainCameraMp: 108, lenses: 2, batteryMah: 5000, ramGb: 8, storages: [256], fiveG: false, biometric: "fingerprint" }),
  p({ id: "tecno-camon-20-pro", brand: "Tecno", name: "Camon 20 Pro", year: 2023, display: '6.67" AMOLED 120Hz', chip: "Helio G99", mainCameraMp: 64, lenses: 3, batteryMah: 5000, ramGb: 8, storages: [256], fiveG: false, biometric: "fingerprint" }),
  p({ id: "tecno-camon-30-pro", brand: "Tecno", name: "Camon 30 Pro 5G", year: 2024, display: '6.78" AMOLED 144Hz', chip: "Dimensity 8200 Ultimate", mainCameraMp: 50, lenses: 3, batteryMah: 5000, ramGb: 12, storages: [512], fiveG: true, biometric: "fingerprint" }),
  p({ id: "tecno-phantom-x2-pro", brand: "Tecno", name: "Phantom X2 Pro", year: 2022, display: '6.8" AMOLED 120Hz', chip: "Dimensity 9000", mainCameraMp: 50, lenses: 3, batteryMah: 5160, ramGb: 12, storages: [256], fiveG: true, biometric: "fingerprint" }),

  // Infinix
  p({ id: "infinix-hot-40i", brand: "Infinix", name: "Hot 40i", year: 2023, display: '6.56" LCD 90Hz', chip: "Unisoc T606", mainCameraMp: 50, lenses: 2, batteryMah: 5000, ramGb: 8, storages: [128, 256], fiveG: false, biometric: "fingerprint" }),
  p({ id: "infinix-note-30", brand: "Infinix", name: "Note 30", year: 2023, display: '6.78" LCD 120Hz', chip: "Helio G99", mainCameraMp: 64, lenses: 3, batteryMah: 5000, ramGb: 8, storages: [128, 256], fiveG: false, biometric: "fingerprint" }),
  p({ id: "infinix-note-40-pro", brand: "Infinix", name: "Note 40 Pro", year: 2024, display: '6.78" AMOLED 120Hz', chip: "Helio G99 Ultimate", mainCameraMp: 108, lenses: 3, batteryMah: 5000, ramGb: 8, storages: [256], fiveG: false, biometric: "fingerprint" }),
  p({ id: "infinix-zero-30", brand: "Infinix", name: "Zero 30 5G", year: 2023, display: '6.78" AMOLED 144Hz', chip: "Dimensity 8020", mainCameraMp: 108, lenses: 3, batteryMah: 5000, ramGb: 12, storages: [256], fiveG: true, biometric: "fingerprint" }),

  // Xiaomi
  p({ id: "redmi-13c", brand: "Xiaomi", name: "Redmi 13C", year: 2023, display: '6.74" LCD 90Hz', chip: "Helio G85", mainCameraMp: 50, lenses: 3, batteryMah: 5000, ramGb: 4, storages: [128], fiveG: false, biometric: "fingerprint" }),
  p({ id: "redmi-note-12", brand: "Xiaomi", name: "Redmi Note 12", year: 2023, display: '6.67" AMOLED 120Hz', chip: "Snapdragon 685", mainCameraMp: 50, lenses: 3, batteryMah: 5000, ramGb: 6, storages: [128], fiveG: false, biometric: "fingerprint" }),
  p({ id: "redmi-note-13-pro", brand: "Xiaomi", name: "Redmi Note 13 Pro", year: 2024, display: '6.67" AMOLED 120Hz', chip: "Helio G99 Ultra", mainCameraMp: 200, lenses: 3, batteryMah: 5000, ramGb: 8, storages: [256], fiveG: false, biometric: "fingerprint" }),

  // Google
  p({ id: "pixel-6-pro", brand: "Google", name: "Pixel 6 Pro", year: 2021, display: '6.7" OLED 120Hz', chip: "Google Tensor", mainCameraMp: 50, lenses: 3, batteryMah: 5003, ramGb: 12, storages: [128, 256], fiveG: true, biometric: "fingerprint" }),
  p({ id: "pixel-7-pro", brand: "Google", name: "Pixel 7 Pro", year: 2022, display: '6.7" OLED 120Hz', chip: "Tensor G2", mainCameraMp: 50, lenses: 3, batteryMah: 5000, ramGb: 12, storages: [128, 256, 512], fiveG: true, biometric: "fingerprint" }),
  p({ id: "pixel-8-pro", brand: "Google", name: "Pixel 8 Pro", year: 2023, display: '6.7" OLED 120Hz', chip: "Tensor G3", mainCameraMp: 50, lenses: 3, batteryMah: 5050, ramGb: 12, storages: [128, 256, 512], fiveG: true, biometric: "fingerprint" }),
];

const byId = new Map(PHONES.map((m) => [m.id, m]));

export function getPhone(id: string): PhoneModel | undefined {
  return byId.get(id);
}

export const BRANDS = Array.from(new Set(PHONES.map((m) => m.brand)));

export function storageLabel(gb: number): string {
  return gb >= 1024 ? `${gb / 1024}TB` : `${gb}GB`;
}
