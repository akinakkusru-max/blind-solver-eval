// Ders 6: koşul (if)
// Çalıştırmak için: npx tsx oyun/ders6.ts

const esik = 2 // kaç kat uzunsa alarm verelim

// Aynı kararı üç farklı soru için dener.
function karar(dogruUzunluk: number, kisaUzunluk: number) {
  const kat = dogruUzunluk / kisaUzunluk
  // if (koşul) { doğruysa bunu yap } else { yanlışsa bunu yap }
  if (kat >= esik) {
    console.log(`${dogruUzunluk} / ${kisaUzunluk} = ${kat} kat  ->  İŞARETLE (cevap ele veriliyor)`)
  } else {
    console.log(`${dogruUzunluk} / ${kisaUzunluk} = ${kat} kat  ->  TEMİZ (şıklar dengeli)`)
  }
}

karar(32, 4) // senin sorun: kısa şık 4 harf
karar(32, 20) // kısa şık 20 harf olsaydı
karar(32, 16) // tam sınırda: 2 kat
