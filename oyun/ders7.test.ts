// Ders 7: test
// Her "it" bir test. "expect(x).toBe(y)" = "x, y olmalı; değilse KIRMIZI yan".
import { describe, expect, it } from 'vitest'
import { cokKelimeliMi, kelimeSayisi } from './ders7.js'

describe('kelimeSayisi', () => {
  it('iki kelimeyi sayar', () => {
    expect(kelimeSayisi('Спасибо хорошо')).toBe(2)
  })
})

describe('cokKelimeliMi', () => {
  it('cevabı ele veren soruyu yakalar', () => {
    // doğru şık 3 kelime, diğerleri 1 kelime -> 3 kat -> EVET
    expect(cokKelimeliMi('Меня зовут Анна', ['Да', 'Нет', 'Хорошо'])).toBe(true)
  })

  it('dengeli soruyu temiz bırakır', () => {
    // hepsi 1 kelime -> 1 kat -> HAYIR
    expect(cokKelimeliMi('живу', ['живёт', 'живёшь', 'живут'])).toBe(false)
  })
})
