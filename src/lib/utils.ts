import dayjs from 'dayjs'

export function getYear(date: string): string | null {
  return date ? dayjs(date).format('YYYY') : null
}

export function pluralize(number: number, word: string) {
  return number > 1 ? word + 's' : word
}
