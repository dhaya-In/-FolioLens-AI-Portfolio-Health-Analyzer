import axios from 'axios'

const BASE = '/api/portfolio'

export async function uploadCSV(file) {
  const form = new FormData()
  form.append('file', file)
  const res = await axios.post(`${BASE}/upload`, form)
  return res.data
}

export async function analyzePortfolio(file, columnMapping) {
  const form = new FormData()
  form.append('file', file)
  form.append('column_mapping', JSON.stringify(columnMapping))
  const res = await axios.post(`${BASE}/analyze`, form)
  return res.data
}
