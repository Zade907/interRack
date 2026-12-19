const skills = [
  ['JavaScript', 'JavaScript'], ['TypeScript', 'TypeScript'], ['Python', 'Python'], ['Java', 'Java'],
  ['C++', 'C\\+\\+'], ['C#', 'C#'], ['Go', 'Golang'], ['Rust', 'Rust'], ['Kotlin', 'Kotlin'],
  ['React', 'React(?:\\.js)?'], ['Angular', 'Angular'], ['Vue', 'Vue(?:\\.js)?'], ['HTML', 'HTML5?'],
  ['CSS', 'CSS3?'], ['Node.js', 'Node\\.?js'], ['Express', 'Express(?:\\.js)?'], ['Django', 'Django'],
  ['Spring Boot', 'Spring Boot'], ['REST APIs', 'REST APIs?'], ['GraphQL', 'GraphQL'], ['SQL', 'SQL'],
  ['PostgreSQL', 'PostgreSQL'], ['MySQL', 'MySQL'], ['MongoDB', 'MongoDB'], ['Redis', 'Redis'],
  ['Git', 'Git'], ['Docker', 'Docker'], ['Kubernetes', 'Kubernetes'], ['AWS', 'AWS'], ['Azure', 'Azure'],
  ['Google Cloud', 'Google Cloud|GCP'], ['Linux', 'Linux'], ['Figma', 'Figma'], ['Excel', 'Excel'],
  ['Power BI', 'Power BI'], ['Tableau', 'Tableau'], ['Data structures', 'Data structures'],
  ['Machine learning', 'Machine learning'], ['Statistics', 'Statistics'], ['Data analysis', 'Data analysis'],
].map(([name, pattern]) => [name, new RegExp(`(?:^|[^\\p{L}\\p{N}])(?:${pattern})(?=$|[^\\p{L}\\p{N}])`, 'iu')])

const roleWords = /\b(?:intern(?:ship)?|developer|engineer|analyst|designer|associate|researcher|assistant|trainee|specialist|coordinator)\b/i
const roleLabel = /^(?:job title|position|role)\s*[:：]/i
const companyLabel = /^(?:company(?: name)?|employer|organisation|organization)\s*[:：]/i
const stipendLabel = /^(?:stipend|salary|pay|compensation)\s*[:：]/i
const prepHeading = /^(?:(?:preferred|required|desired|technical|key)\s+)?(?:skills|qualifications|requirements|what you(?:'|’)ll need)\s*(?:[:：]\s*(.*))?$/i
const jobBoard = /^(?:LinkedIn|Indeed|Glassdoor|Wellfound|Internshala)$/i

function fieldFromLines(lines, label) {
  const index = lines.findIndex((line) => label.test(line))
  if (index === -1) return ''

  const inlineValue = lines[index].replace(label, '').trim()
  const following = lines[index + 1] ?? ''
  return inlineValue || (/^[^:：]+$/.test(following) ? following : '')
}

function prepDetails(lines) {
  const headingIndex = lines.findIndex((line) => prepHeading.test(line))
  if (headingIndex === -1) return []

  const inline = lines[headingIndex].match(prepHeading)[1]
  if (inline) return [inline.slice(0, 220)]

  const details = []
  for (const line of lines.slice(headingIndex + 1, headingIndex + 6)) {
    if (/^(?:responsibilities|benefits|about|how to apply|location|job type|salary|stipend)\b/i.test(line) || /[:：]$/.test(line)) break
    details.push(line.replace(/^[-•*]\s*/, '').slice(0, 220))
  }
  return details
}

export function extractApplication(text, { title = '', heading = '' } = {}) {
  const lines = text.slice(0, 16000).split(/\r?\n/).map((line) => line.trim().replace(/\s+/g, ' ')).filter(Boolean)
  const [shortTitle, titleCompany = '', board = '', extra] = title.split(/\s+\|\s+/).map((part) => part.trim())
  const titleParts = [heading.slice(0, 240), shortTitle.slice(0, 240), ...lines.slice(0, 6)]
    .map((line) => line.match(/^(.+?)\s+(?:at|@)\s+(.+)$/i))
    .find((parts) => parts && roleWords.test(parts[1]) && parts[0].length <= 160)

  let role = fieldFromLines(lines, roleLabel) || titleParts?.[1]
  if (!role) {
    role = [heading, shortTitle, ...lines.slice(0, 6)].find((line) => (
      line.length <= 100 && roleWords.test(line) && !/^\w+\s*[:：]|^(?:we|our|join|apply|about|looking|hiring)\b/i.test(line)
    )) || ''
  }

  const employerFromBoard = !extra && jobBoard.test(board) && roleWords.test(shortTitle) && !jobBoard.test(titleCompany)
    ? titleCompany
    : ''
  const company = fieldFromLines(lines, companyLabel) || titleParts?.[2] || employerFromBoard
  const stipend = fieldFromLines(lines, stipendLabel) || lines.find((line) => (
    line.length <= 75 && /(?:₹|\$|€|£|\b(?:INR|USD|EUR|GBP)\s*)\s*\d/i.test(line) && /\b(?:stipend|month|hour|week|paid)\b/i.test(line)
  )) || ''
  const searchable = lines.join('\n')
  const mentioned = skills.filter(([, pattern]) => pattern.test(searchable)).map(([name]) => name)
  const requirements = prepDetails(lines)
  const sections = []
  if (mentioned.length) sections.push(`Skills mentioned\n${mentioned.join(', ')}`)
  if (requirements.length) sections.push(`Requirements to review\n${requirements.map((line) => `• ${line}`).join('\n')}`)

  return {
    company: company.slice(0, 120),
    role: role.slice(0, 120),
    stipend: stipend.slice(0, 100),
    notes: sections.join('\n\n').slice(0, 2000),
  }
}
