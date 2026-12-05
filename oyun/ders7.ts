// Ders 7: fonksiyon
// Fonksiyon = bir işe isim verip istediğin kadar tekrar kullanmak.

// Girdi: bir yazı. Çıktı: kaç kelime olduğu.
// (yazı: string) = "yazı tipinde bir girdi al"   : number = "sayı döndür"
export function kelimeSayisi(yazi: string): number {
  return yazi.split(' ').length // boşluklardan böl, parçaları say
}

// Yeni kural: doğru şık, diğer her şıktan en az 3 kat fazla kelimeliyse
// cevap ele veriliyor demektir.
export function cokKelimeliMi(dogruSik: string, digerSiklar: string[]): boolean {
  let enCok = 0 // let = içi değişebilen kutu
  for (const sik of digerSiklar) {
    // for = "her şık için bunu tekrarla"
    if (kelimeSayisi(sik) > enCok) {
      enCok = kelimeSayisi(sik)
    }
  }
  return kelimeSayisi(dogruSik) >= 3 * enCok
}
