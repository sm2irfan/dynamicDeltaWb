import gasImage from '../assets/images/gas.jpg'
import chairmanPhoto from '../assets/images/chairman.jpeg'
import mdPhoto from '../assets/images/Dildar_Hussain_MD_picture.jpeg'
import { galleries, type GalleryPhoto } from './projectGalleries'

/**
 * Single source of truth for site copy. Swapping in final client-approved
 * content means editing this file only — pages read from it.
 */

export const company = {
  name: 'Dynamic Delta Group',
  short: 'Dynamic Delta',
  tagline: 'Quality You Deserve, & Dependability You Can Count On',
  founded: 2005,
  chairman: 'Abdullah Mohammad Abdalla',
  address: 'Citadel Tower, Office No. 1403, Business Bay, Dubai, UAE',
  poBox: 'P.O. Box 86243, Dubai, UAE',
  phones: ['+971 4 269 2659', '+971 4 572 6926'],
  email: 'info@dynamicdelta.net',
  hours: 'Mon – Sat · 08:00 – 17:00',
}

export const nav = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/services', label: 'Services' },
  { to: '/projects', label: 'Projects' },
  { to: '/careers', label: 'Careers' },
  { to: '/contact', label: 'Contact' },
]

/** Photography is placeholder — swap `image` for real project shots. */
export const services = [
  {
    id: 'electromechanical',
    index: '01',
    title: 'Electromechanical Works',
    summary:
      'Full-scope MEP delivery — HVAC, building management systems, fire protection and plumbing, engineered and installed to specification.',
    points: ['HVAC & Chilled Water', 'Building Management Systems', 'Fire Protection', 'Plumbing & Drainage'],
    image: 'https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&w=1600&q=80',
  },
  {
    id: 'electrical',
    index: '02',
    title: 'Electrical & Power Systems',
    summary:
      'Transmission and distribution up to 132kV, LV switchgear manufacturing, substations and full-cycle commissioning.',
    points: ['MV & HV up to 132kV', 'LV Switchgear Manufacturing', 'Substations & Transformers', 'Testing & Commissioning'],
    image: 'https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?auto=format&fit=crop&w=1600&q=80',
  },
  {
    id: 'automation',
    index: '03',
    title: 'Automation Systems',
    summary:
      'PLC, SCADA and distributed control systems that give operators precise, continuous command of plant and building assets.',
    points: ['PLC Programming', 'SCADA Integration', 'Distributed Control', 'ELV & Security Systems'],
    image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1600&q=80',
  },
  {
    id: 'lpg',
    index: '04',
    title: 'LPG Distribution',
    summary:
      'Design, installation and maintenance of centralised LPG networks for residential, hospitality and industrial clients.',
    points: ['Centralised Networks', 'Storage & Bulk Supply', 'Safety Certification', 'Scheduled Maintenance'],
    image: gasImage,
  },
  {
    id: 'interiors',
    index: '05',
    title: 'Interior Design & Fit Out',
    summary:
      'Turnkey interiors from concept through handover — joinery, finishes and services coordinated under one contract.',
    points: ['Concept & Detailing', 'Bespoke Joinery', 'Turnkey Fit Out', 'Snagging & Handover'],
    image: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1600&q=80',
  },
  {
    id: 'facilities',
    index: '06',
    title: 'Facilities Management',
    summary:
      'Hard and soft FM with planned preventive maintenance, keeping assets performing long after handover.',
    points: ['Planned Preventive Maintenance', 'Reactive Response', 'Asset Lifecycle Planning', 'Energy Optimisation'],
    image: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1600&q=80',
  },
  {
    id: 'landscaping',
    index: '07',
    title: 'Landscaping & Pools',
    summary:
      'Hard and soft landscaping, water features and swimming pools — engineered, built and maintained in-house.',
    points: ['Soft & Hard Landscaping', 'Swimming Pools', 'Irrigation Systems', 'Water Features'],
    image: 'https://images.unsplash.com/photo-1571902943202-507ec2618e8f?auto=format&fit=crop&w=1600&q=80',
  },
]

type ProjectInput = {
  id: string
  title: string
  sector: string
  location: string
  /** Completion year; leave '' if not to be shown */
  year: string
  scope: string
  /** Cover photo. Omit when the project has its own photo folder — the first photo is used. */
  image?: string
  /** false keeps a project off the Home page's "Selected Work" (still on the Projects page). */
  showOnHome?: boolean
  /** Optional text shown in the photo gallery */
  description?: string | null
}

export type Project = Omit<ProjectInput, 'image'> & {
  image: string
  /** Real photos from src/assets/projects/<id>/ (empty for stock-photo projects) */
  gallery: GalleryPhoto[]
}

const projectList: ProjectInput[] = [
  {
    // Photos: src/assets/projects/kyoto/ — any image added there joins the gallery
    id: 'kyoto',
    title: 'Kyoto Residential Building',
    sector: 'Residential',
    location: 'Al Barsha South 3, Dubai',
    year: '',
    scope: 'Full MEP Package',
    showOnHome: false,
  },
  {
    id: 'metropolis',
    title: 'Metropolis Tower',
    sector: 'Commercial',
    location: 'Business Bay, Dubai',
    year: '2023',
    scope: 'Full MEP Package',
    image: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1600&q=80',
  },
  {
    id: 'marina-residences',
    title: 'Marina Residences',
    sector: 'Residential',
    location: 'Dubai Marina',
    year: '2022',
    scope: 'HVAC & Plumbing',
    image: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1600&q=80',
  },
  {
    id: 'jebel-ali-substation',
    title: 'Jebel Ali Substation',
    sector: 'Industrial',
    location: 'Jebel Ali Free Zone',
    year: '2023',
    scope: '132kV Transmission',
    image: 'https://images.unsplash.com/photo-1466611653911-95081537e5b7?auto=format&fit=crop&w=1600&q=80',
  },
  {
    id: 'jumeirah-villas',
    title: 'Jumeirah Villas',
    sector: 'Residential',
    location: 'Jumeirah, Dubai',
    year: '2021',
    scope: 'Landscaping & Pools',
    image: 'https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=1600&q=80',
  },
  {
    id: 'downtown-fitout',
    title: 'Downtown Corporate Fit Out',
    sector: 'Interiors',
    location: 'Downtown Dubai',
    year: '2024',
    scope: 'Turnkey Interiors',
    image: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1600&q=80',
  },
  {
    id: 'hospitality-lpg',
    title: 'Hospitality LPG Network',
    sector: 'Industrial',
    location: 'Deira, Dubai',
    year: '2022',
    scope: 'Centralised LPG',
    image: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1600&q=80',
  },
]

/**
 * Projects with their photo galleries attached. A project whose folder has no
 * photos yet (and no stock image) is left out until photos are added.
 */
export const projects: Project[] = projectList.flatMap((p) => {
  const gallery = galleries[p.id] ?? []
  const image = gallery[0]?.card ?? p.image
  return image ? [{ ...p, image, gallery }] : []
})

export const stats = [
  { value: 20, suffix: '+', label: 'Years in the Emirates' },
  { value: 450, suffix: '+', label: 'Projects Delivered' },
  { value: 7, suffix: '', label: 'Specialist Divisions' },
  { value: 132, suffix: 'kV', label: 'Transmission Capability' },
]

/**
 * Leadership messages shown on the About page — wording copied exactly from
 * dynamicdelta.net/about-us/chairman-message/ and /about-us/md-message/.
 * `quote` is the line pulled out large above each message.
 */
export const leadership = [
  {
    id: 'chairman',
    eyebrow: "Chairman's Message",
    name: 'Abdallah Mohamed',
    role: 'Dynamic Delta Group Chairman',
    photo: chairmanPhoto,
    quote: 'We continue to raise the bar to achieve market leadership.',
    paragraphs: [
      'Abdallah Mohamed is the Group Chairman of Dynamic Delta Group, a Dubai-based group of companies that provides integrated MEP Engineering, facilities management, interior fit out, landscaping and swimming pool services though out Dubai.',
      'Dynamic Delta Electromechanical Works LLC led the phenomenal rise to become a benchmark of quality services and efficiency across the Dubai, constantly expanding the scope of its services and dramatically growing its prestigious client base to include the best companies in the region. We continue to raise the bar to achieve market leadership, resulting in a significant impact on Dynamic Delta’s stellar portfolio of projects and recognized partners”',
    ],
    signOff: 'Thank you,',
  },
  {
    id: 'md',
    eyebrow: "Managing Director's Message",
    name: 'Dildar Hussain',
    role: 'CEO & Managing Director – Dynamic Delta Group',
    photo: mdPhoto,
    quote: 'We value and invest in our employees, fostering a sense of accountability, reliability and responsibility.',
    paragraphs: [
      'Dildar joined the MEP industry in 2003 and later become Chief Executive Officer & Managing Director of Dynamic Delta Group. He has extensive international experience and leading the organization in its mission to inspire engineering team in quality M&E design, technical advice to institutional and commercial clients throughout the UAE and Clients from other countries.',
      'His professional approaches and experience in a diverse portfolio of projects supported the massive number of MEP turnkey jobs in the delivery of complex projects across the industry. He has successfully managed high-rise residential & commercial, hotels, malls, community, airport, villas, schools, etc.',
      'As per his vision, he said; “We value and invest in our employees, fostering a sense of accountability, reliability and responsibility within our directly employed workforce. We are proud of our reputation which we gained in very small time. We have a comprehensive Integrated Management System which governs our quality, health & safety and environmental processes. We are fully committed to QSE, which can be demonstrated through our accreditation to ISO 9001:2015, ISO 14001:2015 and ISO45001:2018 standards”.',
      'He added; “Nothing speaks more to our integrity and commitment to client service and sustainable handover in timelines. We are aiming to scale new heights to create a niche in MEP industry and is striving unwavering towards goal. The good business is based on a good relationship, trustworthy performance, and trustworthy partnership all of which comes from that foundation of trust.”',
    ],
    signOff: 'Thanks',
  },
]

export const values = [
  {
    title: 'Accountable & Responsible',
    body: 'We own the outcome. Every commitment on a Dynamic Delta programme is tracked, reported and honoured.',
  },
  {
    title: 'Integrity & Honesty',
    body: 'Transparent pricing, candid reporting and no surprises at handover — the reason clients return to us.',
  },
  {
    title: 'Motivated & Professional',
    body: 'Chartered engineers and certified technicians, continuously trained across every discipline we deliver.',
  },
  {
    title: 'Safety Without Compromise',
    body: 'HSE is not a department. It is the precondition for every hour worked on every site we hold.',
  },
]

export const capabilities = [
  'HVAC',
  'Building Management Systems',
  'Fire Protection',
  'Plumbing',
  'PLC & SCADA',
  '132kV Transmission',
  'LV Switchgear',
  'LPG Distribution',
  'Interior Fit Out',
  'Facilities Management',
  'Landscaping',
  'Swimming Pools',
]
