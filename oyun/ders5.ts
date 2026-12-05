// Ders 5: değişken, yazı, sayı
// Çalıştırmak için: npx tsx oyun/ders5.ts

// 1) Değişken: bir değere isim verilen kutu.
//    const = "bu kutunun içi değişmeyecek"
const dogruSik = 'Спасибо хорошо а у тебя как дела'
const kisaSik = 'Да'

// 2) .length = yazının kaç harften oluştuğu (boşluklar da sayılır)
const dogruUzunluk = dogruSik.length
const kisaUzunluk = kisaSik.length

// 3) Sayılarla işlem: / bölme demek
const kat = dogruUzunluk / kisaUzunluk

// 4) console.log = ekrana yaz
console.log('Doğru şık:', dogruUzunluk, 'harf')
console.log('Kısa şık:', kisaUzunluk, 'harf')
console.log('Doğru şık', kat, 'kat uzun')
