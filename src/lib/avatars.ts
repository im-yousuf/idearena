// Ported from Stitch "Battle — Pick an Avatar" screen (IDEArena project).
// Glossy 3D animal avatars + accessories. Keep visuals consistent with Stitch.

export type AvatarChoice = { animal: number; accessory: number };

export const AVATAR_ANIMALS_COUNT = 19;
export const AVATAR_ACCESSORIES_COUNT = 15;
export const DEFAULT_AVATAR: AvatarChoice = { animal: 2, accessory: 0 };

export const AVATAR_ANIMAL_LABELS = [
  'Dog','Cat','Fox','Panda','Koala','Tiger','Lion','Frog','Monkey','Rabbit','Bear','Cow','Penguin','Owl','Unicorn','Dragon','Octopus','Turtle','Hamster'
];

export const AVATAR_ACCESSORY_LABELS = [
  'Crown','Top hat','Cap','Graduation cap','Glasses','Sunglasses','Headphones','Bow','Scarf','Backpack','Helmet','Flower','Banana','Pizza slice','Duck'
];

    // 19 High-Contrast 3D Animal Avatars (no pig): 🐶 🐱 🦊 🐼 🐨 🐯 🦁 🐸 🐵 🐰 🐻 🐮 🐧 🦉 🦄 🐲 🐙 🐢 🐹
    export const ANIMALS = [
      { id: 'dog', face: '#F5A65B', faceDark: '#B86522', ear: '#8C491C', earDark: '#52260A', inner: '#5E2D0E', muzzle: '#FFE8CC', nose: '#1F1B3A', type: 'floppy_ears' },
      { id: 'cat', face: '#FFB82E', faceDark: '#D17800', ear: '#FF9914', earDark: '#B85D00', inner: '#FF6B8B', muzzle: '#FFF4D6', nose: '#E8436B', type: 'cat_ears' },
      { id: 'fox', face: '#FF682C', faceDark: '#B83307', ear: '#FF682C', earDark: '#A82E05', inner: '#1F1B3A', muzzle: '#FFFFFF', nose: '#1F1B3A', type: 'fox_ears' },
      { id: 'panda', face: '#FFFFFF', faceDark: '#C8CFE0', ear: '#231E3D', earDark: '#0F0C1F', inner: '#231E3D', muzzle: '#F2F4FA', nose: '#1F1B3A', type: 'panda' },
      { id: 'koala', face: '#9AA6BA', faceDark: '#5E6B82', ear: '#828FA6', earDark: '#4D586E', inner: '#FFFFFF', muzzle: '#DCE2EC', nose: '#1F1B3A', type: 'koala' },
      { id: 'tiger', face: '#FF8C1A', faceDark: '#BA4D00', ear: '#FF8C1A', earDark: '#A34300', inner: '#FFD699', muzzle: '#FFF5E1', nose: '#E8436B', type: 'tiger' },
      { id: 'lion', face: '#FFC233', faceDark: '#CC7E00', ear: '#B84B14', earDark: '#732806', inner: '#FFE6A3', muzzle: '#FFF4D6', nose: '#5E2A0C', type: 'lion' },
      { id: 'frog', face: '#38D96B', faceDark: '#168C3B', ear: '#38D96B', earDark: '#127832', inner: '#9EF7BA', muzzle: '#B8F7C8', nose: '#0E5926', type: 'frog' },
      { id: 'monkey', face: '#9E582B', faceDark: '#5C2C0F', ear: '#8F4E24', earDark: '#4F240A', inner: '#F7CFA4', muzzle: '#FCE0BE', nose: '#3D1F0A', type: 'monkey' },
      { id: 'rabbit', face: '#FFFFFF', faceDark: '#D1C4D9', ear: '#FFFFFF', earDark: '#C7B8D1', inner: '#FF7597', muzzle: '#FFFFFF', nose: '#E8436B', type: 'rabbit' },
      { id: 'bear', face: '#AD642D', faceDark: '#69340F', ear: '#8C491C', earDark: '#52260A', inner: '#E8B88A', muzzle: '#F5D2AD', nose: '#1F1B3A', type: 'round_ears' },
      { id: 'cow', face: '#FFFFFF', faceDark: '#CBD2E3', ear: '#231E3D', earDark: '#0F0C1F', inner: '#FF82AC', muzzle: '#FFC2D6', nose: '#BD3C6B', type: 'cow' },
      { id: 'penguin', face: '#2A3154', faceDark: '#12162B', ear: '#232947', earDark: '#0E1124', inner: '#FFFFFF', muzzle: '#FFFFFF', nose: '#FF981A', type: 'penguin' },
      { id: 'owl', face: '#9E5E32', faceDark: '#5E3214', ear: '#733F1D', earDark: '#42210B', inner: '#FFF5E6', muzzle: '#F5DFC6', nose: '#FF981A', type: 'owl' },
      { id: 'unicorn', face: '#FFFFFF', faceDark: '#D6C7EB', ear: '#FFFFFF', earDark: '#CBB8E6', inner: '#FF85BD', muzzle: '#FFE0F0', nose: '#E64993', type: 'unicorn' },
      { id: 'dragon', face: '#24C986', faceDark: '#0E7D4F', ear: '#189E67', earDark: '#0A5E3B', inner: '#FFD147', muzzle: '#A6F4D2', nose: '#094D31', type: 'dragon' },
      { id: 'octopus', face: '#FF4F67', faceDark: '#B81D34', ear: '#FF4F67', earDark: '#A3172C', inner: '#FFB3BD', muzzle: '#FF9EAA', nose: '#8C1123', type: 'octopus' },
      { id: 'turtle', face: '#38CC77', faceDark: '#158244', ear: '#1B8C4C', earDark: '#0D572D', inner: '#A9DFBF', muzzle: '#B7E8CA', nose: '#0B4D27', type: 'turtle' },
      { id: 'hamster', face: '#FFBF5E', faceDark: '#CC7C14', ear: '#EB9D28', earDark: '#A66308', inner: '#FF829E', muzzle: '#FFF7E8', nose: '#E8436B', type: 'hamster' }
    ];


    export function animalSvgMarkup(idx: number): string {
      const a = ANIMALS[idx] || ANIMALS[0];
      const uid = `a${idx}_${String(idx)}`;
      let back = '';
      let head = `<ellipse cx="50" cy="54" rx="27" ry="24" fill="url(#${uid}_face)" stroke="#1F1B3A" stroke-width="2.5"/>`;
      let details = '';
      let eyes = `
        <path d="M35 43 Q39 40.5 43 43" fill="none" stroke="#1F1B3A" stroke-width="1.6" stroke-linecap="round" opacity="0.45"/>
        <path d="M57 43 Q61 40.5 65 43" fill="none" stroke="#1F1B3A" stroke-width="1.6" stroke-linecap="round" opacity="0.45"/>
        <circle cx="39" cy="50" r="4.8" fill="#1F1B3A"/>
        <circle cx="37.4" cy="48.1" r="1.9" fill="#FFFFFF"/>
        <circle cx="40.6" cy="51.6" r="0.9" fill="#FFFFFF" opacity="0.75"/>
        <circle cx="61" cy="50" r="4.8" fill="#1F1B3A"/>
        <circle cx="59.4" cy="48.1" r="1.9" fill="#FFFFFF"/>
        <circle cx="62.6" cy="51.6" r="0.9" fill="#FFFFFF" opacity="0.75"/>
      `;
      let mouth = `
        <ellipse cx="50" cy="58.5" rx="4.6" ry="3.3" fill="${a.nose}"/>
        <ellipse cx="48.7" cy="57.4" rx="1.6" ry="0.9" fill="#FFFFFF" opacity="0.65"/>
        <path d="M44 64.5 Q50 69.5 56 64.5" fill="none" stroke="#1F1B3A" stroke-width="2.2" stroke-linecap="round"/>
      `;

      if (a.type === 'floppy_ears') {
        back = `
          <ellipse cx="22" cy="54" rx="9" ry="15.5" transform="rotate(14 22 54)" fill="url(#${uid}_ear)" stroke="#1F1B3A" stroke-width="2.4"/>
          <ellipse cx="78" cy="54" rx="9" ry="15.5" transform="rotate(-14 78 54)" fill="url(#${uid}_ear)" stroke="#1F1B3A" stroke-width="2.4"/>
          <path d="M19 46 Q21 55 20 63" fill="none" stroke="#FFFFFF" stroke-width="1.4" opacity="0.25" stroke-linecap="round"/>
          <path d="M81 46 Q79 55 80 63" fill="none" stroke="#FFFFFF" stroke-width="1.4" opacity="0.25" stroke-linecap="round"/>
        `;
        details = `
          <ellipse cx="38" cy="46" rx="7" ry="6" fill="${a.ear}" opacity="0.28"/>
          <ellipse cx="50" cy="62.5" rx="13.5" ry="9.5" fill="url(#${uid}_muzzle)" stroke="#1F1B3A" stroke-width="1.2" stroke-opacity="0.18"/>
          <path d="M47 67 Q50 73 53 67 Z" fill="#FF6B8B" stroke="#1F1B3A" stroke-width="1.4"/>
          <circle cx="42" cy="61" r="0.9" fill="#1F1B3A" opacity="0.45"/><circle cx="44" cy="63" r="0.9" fill="#1F1B3A" opacity="0.45"/>
          <circle cx="58" cy="61" r="0.9" fill="#1F1B3A" opacity="0.45"/><circle cx="56" cy="63" r="0.9" fill="#1F1B3A" opacity="0.45"/>
        `;
      } else if (a.type === 'cat_ears') {
        back = `
          <polygon points="26,44 22,20 41,34" fill="url(#${uid}_ear)" stroke="#1F1B3A" stroke-width="2.4" stroke-linejoin="round"/>
          <polygon points="74,44 78,20 59,34" fill="url(#${uid}_ear)" stroke="#1F1B3A" stroke-width="2.4" stroke-linejoin="round"/>
          <polygon points="27,40 25,27 36,35" fill="${a.inner}"/>
          <polygon points="73,40 75,27 64,35" fill="${a.inner}"/>
        `;
        details = `
          <path d="M45 34 L45 39 M50 32 L50 39 M55 34 L55 39" stroke="#C96B0C" stroke-width="2.2" stroke-linecap="round"/>
          <ellipse cx="50" cy="62" rx="11" ry="7.5" fill="url(#${uid}_muzzle)"/>
          <line x1="18" y1="55" x2="31" y2="57" stroke="#1F1B3A" stroke-width="1.9" stroke-linecap="round"/>
          <line x1="18" y1="62" x2="31" y2="61" stroke="#1F1B3A" stroke-width="1.9" stroke-linecap="round"/>
          <line x1="82" y1="55" x2="69" y2="57" stroke="#1F1B3A" stroke-width="1.9" stroke-linecap="round"/>
          <line x1="82" y1="62" x2="69" y2="61" stroke="#1F1B3A" stroke-width="1.9" stroke-linecap="round"/>
        `;
      } else if (a.type === 'fox_ears') {
        back = `
          <polygon points="25,44 20,19 42,33" fill="url(#${uid}_ear)" stroke="#1F1B3A" stroke-width="2.4" stroke-linejoin="round"/>
          <polygon points="75,44 80,19 58,33" fill="url(#${uid}_ear)" stroke="#1F1B3A" stroke-width="2.4" stroke-linejoin="round"/>
          <polygon points="24,29 20,19 31,26" fill="#241C38"/>
          <polygon points="76,29 80,19 69,26" fill="#241C38"/>
          <polygon points="28,39 27,31 35,35" fill="#FFD1B8"/>
          <polygon points="72,39 73,31 65,35" fill="#FFD1B8"/>
        `;
        details = `
          <path d="M23 57 Q37 55 50 68 Q63 55 77 57 Q71 76 50 78 Q29 76 23 57 Z" fill="url(#${uid}_muzzle)"/>
          <circle cx="39" cy="41" r="1.4" fill="#FFE0CC"/><circle cx="61" cy="41" r="1.4" fill="#FFE0CC"/>
        `;
      } else if (a.type === 'panda') {
        back = `
          <circle cx="27" cy="33" r="9.5" fill="url(#${uid}_ear)" stroke="#1F1B3A" stroke-width="2.4"/>
          <circle cx="73" cy="33" r="9.5" fill="url(#${uid}_ear)" stroke="#1F1B3A" stroke-width="2.4"/>
          <ellipse cx="25" cy="30" rx="3" ry="1.8" fill="#FFFFFF" opacity="0.22" transform="rotate(-25 25 30)"/>
          <ellipse cx="71" cy="30" rx="3" ry="1.8" fill="#FFFFFF" opacity="0.22" transform="rotate(-25 71 30)"/>
        `;
        details = `
          <ellipse cx="38" cy="50" rx="8.8" ry="10.2" transform="rotate(-18 38 50)" fill="${a.ear}"/>
          <ellipse cx="62" cy="50" rx="8.8" ry="10.2" transform="rotate(18 62 50)" fill="${a.ear}"/>
          <ellipse cx="50" cy="63" rx="11" ry="7.5" fill="#FFFFFF" opacity="0.7"/>
        `;
        eyes = `
          <circle cx="38.5" cy="50" r="3.6" fill="#FFFFFF"/>
          <circle cx="38.5" cy="50" r="2" fill="#1F1B3A"/>
          <circle cx="37.6" cy="49" r="0.9" fill="#FFFFFF"/>
          <circle cx="61.5" cy="50" r="3.6" fill="#FFFFFF"/>
          <circle cx="61.5" cy="50" r="2" fill="#1F1B3A"/>
          <circle cx="60.6" cy="49" r="0.9" fill="#FFFFFF"/>
        `;
      } else if (a.type === 'koala') {
        back = `
          <circle cx="22" cy="44" r="12.5" fill="url(#${uid}_ear)" stroke="#1F1B3A" stroke-width="2.4"/>
          <circle cx="78" cy="44" r="12.5" fill="url(#${uid}_ear)" stroke="#1F1B3A" stroke-width="2.4"/>
          <path d="M16 44 Q18 38 24 39 Q28 42 26 49 Q20 51 16 44 Z" fill="${a.inner}"/>
          <path d="M84 44 Q82 38 76 39 Q72 42 74 49 Q80 51 84 44 Z" fill="${a.inner}"/>
        `;
        mouth = `
          <ellipse cx="50" cy="57.5" rx="5.8" ry="7.8" fill="#2A2547"/>
          <ellipse cx="48.2" cy="54.2" rx="1.9" ry="2.6" fill="#FFFFFF" opacity="0.45"/>
          <path d="M45 68.5 Q50 71.5 55 68.5" fill="none" stroke="#1F1B3A" stroke-width="2.1" stroke-linecap="round"/>
        `;
      } else if (a.type === 'tiger') {
        back = `
          <circle cx="27" cy="34" r="8.8" fill="url(#${uid}_ear)" stroke="#1F1B3A" stroke-width="2.4"/>
          <circle cx="73" cy="34" r="8.8" fill="url(#${uid}_ear)" stroke="#1F1B3A" stroke-width="2.4"/>
          <circle cx="27" cy="34" r="4.2" fill="${a.inner}"/>
          <circle cx="73" cy="34" r="4.2" fill="${a.inner}"/>
        `;
        details = `
          <path d="M44 31 L50 38 L56 31 M47 36 L50 41 L53 36" fill="none" stroke="#1F1B3A" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M24 49 L32 51 M24 55 L32 56 M76 49 L68 51 M76 55 L68 56" stroke="#1F1B3A" stroke-width="2.4" stroke-linecap="round"/>
          <ellipse cx="50" cy="63" rx="12.5" ry="9" fill="url(#${uid}_muzzle)"/>
          <circle cx="43" cy="62" r="0.9" fill="#1F1B3A" opacity="0.45"/><circle cx="57" cy="62" r="0.9" fill="#1F1B3A" opacity="0.45"/>
        `;
      } else if (a.type === 'lion') {
        back = `
          <g fill="url(#${uid}_ear)" stroke="#1F1B3A" stroke-width="2.2">
            <circle cx="50" cy="24" r="10"/><circle cx="68" cy="29" r="10"/><circle cx="78" cy="46" r="10"/>
            <circle cx="75" cy="65" r="10"/><circle cx="60" cy="77" r="10"/><circle cx="40" cy="77" r="10"/>
            <circle cx="25" cy="65" r="10"/><circle cx="22" cy="46" r="10"/><circle cx="32" cy="29" r="10"/>
          </g>
          <circle cx="50" cy="53" r="28" fill="url(#${uid}_ear)"/>
        `;
        head = `<ellipse cx="50" cy="54" rx="23" ry="21" fill="url(#${uid}_face)" stroke="#1F1B3A" stroke-width="2.4"/>`;
        details = `<ellipse cx="50" cy="62.5" rx="11.5" ry="8.2" fill="url(#${uid}_muzzle)"/>`;
      } else if (a.type === 'frog') {
        back = `
          <circle cx="34" cy="35" r="10.5" fill="url(#${uid}_face)" stroke="#1F1B3A" stroke-width="2.4"/>
          <circle cx="66" cy="35" r="10.5" fill="url(#${uid}_face)" stroke="#1F1B3A" stroke-width="2.4"/>
        `;
        details = `<ellipse cx="50" cy="64" rx="18" ry="10" fill="#B8F7C8" opacity="0.65"/>`;
        eyes = `
          <circle cx="34" cy="35" r="6.2" fill="#FFFFFF" stroke="#1F1B3A" stroke-width="2"/>
          <circle cx="34" cy="35" r="3.4" fill="#1F1B3A"/>
          <circle cx="32.6" cy="33.5" r="1.4" fill="#FFFFFF"/>
          <circle cx="66" cy="35" r="6.2" fill="#FFFFFF" stroke="#1F1B3A" stroke-width="2"/>
          <circle cx="66" cy="35" r="3.4" fill="#1F1B3A"/>
          <circle cx="64.6" cy="33.5" r="1.4" fill="#FFFFFF"/>
        `;
        mouth = `
          <circle cx="46" cy="53" r="1.2" fill="#1E824C"/><circle cx="54" cy="53" r="1.2" fill="#1E824C"/>
          <path d="M35 58 Q50 69 65 58" fill="none" stroke="#1F1B3A" stroke-width="2.5" stroke-linecap="round"/>
        `;
      } else if (a.type === 'monkey') {
        back = `
          <circle cx="20" cy="51" r="9.8" fill="url(#${uid}_ear)" stroke="#1F1B3A" stroke-width="2.4"/>
          <circle cx="80" cy="51" r="9.8" fill="url(#${uid}_ear)" stroke="#1F1B3A" stroke-width="2.4"/>
          <circle cx="20" cy="51" r="5.2" fill="${a.inner}"/>
          <circle cx="80" cy="51" r="5.2" fill="${a.inner}"/>
          <path d="M47 30 Q50 21 55 28" fill="none" stroke="#1F1B3A" stroke-width="2.5" stroke-linecap="round"/>
        `;
        details = `
          <ellipse cx="39" cy="49" rx="10.2" ry="9.2" fill="url(#${uid}_muzzle)"/>
          <ellipse cx="61" cy="49" rx="10.2" ry="9.2" fill="url(#${uid}_muzzle)"/>
          <ellipse cx="50" cy="63" rx="17.5" ry="11.5" fill="url(#${uid}_muzzle)"/>
        `;
        mouth = `
          <circle cx="47" cy="57" r="1.5" fill="${a.nose}"/><circle cx="53" cy="57" r="1.5" fill="${a.nose}"/>
          <path d="M42 64 Q50 70 58 64" fill="none" stroke="#1F1B3A" stroke-width="2.3" stroke-linecap="round"/>
        `;
      } else if (a.type === 'rabbit') {
        back = `
          <ellipse cx="36" cy="24" rx="7.8" ry="17.5" transform="rotate(-12 36 24)" fill="url(#${uid}_ear)" stroke="#1F1B3A" stroke-width="2.4"/>
          <ellipse cx="64" cy="24" rx="7.8" ry="17.5" transform="rotate(12 64 24)" fill="url(#${uid}_ear)" stroke="#1F1B3A" stroke-width="2.4"/>
          <ellipse cx="36" cy="24" rx="4" ry="11.5" transform="rotate(-12 36 24)" fill="${a.inner}"/>
          <ellipse cx="64" cy="24" rx="4" ry="11.5" transform="rotate(12 64 24)" fill="${a.inner}"/>
        `;
        details = `
          <ellipse cx="50" cy="62.5" rx="11" ry="7.5" fill="#FFFFFF" opacity="0.8"/>
          <line x1="21" y1="56" x2="31" y2="57" stroke="#1F1B3A" stroke-width="1.5" stroke-linecap="round" opacity="0.5"/>
          <line x1="79" y1="56" x2="69" y2="57" stroke="#1F1B3A" stroke-width="1.5" stroke-linecap="round" opacity="0.5"/>
        `;
      } else if (a.type === 'round_ears' || a.type === 'hamster') {
        back = `
          <circle cx="27" cy="34" r="9.2" fill="url(#${uid}_ear)" stroke="#1F1B3A" stroke-width="2.4"/>
          <circle cx="73" cy="34" r="9.2" fill="url(#${uid}_ear)" stroke="#1F1B3A" stroke-width="2.4"/>
          <circle cx="27" cy="34" r="4.6" fill="${a.inner}"/>
          <circle cx="73" cy="34" r="4.6" fill="${a.inner}"/>
        `;
        details = `
          <ellipse cx="50" cy="62.5" rx="12.5" ry="8.8" fill="url(#${uid}_muzzle)"/>
          ${a.type === 'hamster' ? '<ellipse cx="30" cy="60" rx="6" ry="4.5" fill="#FFE0B3" opacity="0.9"/><ellipse cx="70" cy="60" rx="6" ry="4.5" fill="#FFE0B3" opacity="0.9"/>' : ''}
        `;
      } else if (a.type === 'cow') {
        back = `
          <ellipse cx="22" cy="43" rx="7" ry="4.5" transform="rotate(-20 22 43)" fill="url(#${uid}_ear)" stroke="#1F1B3A" stroke-width="2.2"/>
          <ellipse cx="78" cy="43" rx="7" ry="4.5" transform="rotate(20 78 43)" fill="url(#${uid}_ear)" stroke="#1F1B3A" stroke-width="2.2"/>
          <path d="M28 35 Q20 22 32 23 Q34 29 36 33 Z" fill="#FFE6A3" stroke="#1F1B3A" stroke-width="2.2"/>
          <path d="M72 35 Q80 22 68 23 Q66 29 64 33 Z" fill="#FFE6A3" stroke="#1F1B3A" stroke-width="2.2"/>
        `;
        details = `
          <ellipse cx="35" cy="40" rx="7.5" ry="5.5" transform="rotate(-14 35 40)" fill="#2A2547"/>
          <ellipse cx="66" cy="43" rx="5" ry="3.5" transform="rotate(18 66 43)" fill="#2A2547"/>
          <ellipse cx="50" cy="64" rx="16.5" ry="10.2" fill="url(#${uid}_muzzle)" stroke="#1F1B3A" stroke-width="2.2"/>
        `;
        mouth = `
          <circle cx="43.5" cy="62" r="2.1" fill="${a.nose}"/><circle cx="56.5" cy="62" r="2.1" fill="${a.nose}"/>
          <path d="M45 68 Q50 71 55 68" fill="none" stroke="#1F1B3A" stroke-width="2" stroke-linecap="round"/>
        `;
      } else if (a.type === 'penguin') {
        details = `
          <path d="M27 52 C27 38 42 36 50 45 C58 36 73 38 73 52 C73 68 62 76 50 76 C38 76 27 68 27 52 Z" fill="url(#${uid}_muzzle)"/>
        `;
        mouth = `
          <polygon points="43.5,56 56.5,56 50,65" fill="#FFA928" stroke="#1F1B3A" stroke-width="2" stroke-linejoin="round"/>
          <line x1="46.5" y1="58" x2="53.5" y2="58" stroke="#FFFFFF" stroke-width="1.3" opacity="0.65" stroke-linecap="round"/>
        `;
      } else if (a.type === 'owl') {
        back = `
          <polygon points="26,38 21,21 40,32" fill="url(#${uid}_ear)" stroke="#1F1B3A" stroke-width="2.4" stroke-linejoin="round"/>
          <polygon points="74,38 79,21 60,32" fill="url(#${uid}_ear)" stroke="#1F1B3A" stroke-width="2.4" stroke-linejoin="round"/>
        `;
        details = `
          <circle cx="38" cy="50" r="11" fill="#FFF8EE" stroke="#1F1B3A" stroke-width="2.2"/>
          <circle cx="62" cy="50" r="11" fill="#FFF8EE" stroke="#1F1B3A" stroke-width="2.2"/>
          <path d="M46 68 L50 71 L54 68" fill="none" stroke="#FFF8EE" stroke-width="1.8" stroke-linecap="round" opacity="0.7"/>
        `;
        eyes = `
          <circle cx="38" cy="50" r="5.2" fill="#1F1B3A"/><circle cx="36.4" cy="48" r="1.9" fill="#FFFFFF"/><circle cx="39.5" cy="51.5" r="0.9" fill="#FFFFFF" opacity="0.7"/>
          <circle cx="62" cy="50" r="5.2" fill="#1F1B3A"/><circle cx="60.4" cy="48" r="1.9" fill="#FFFFFF"/><circle cx="63.5" cy="51.5" r="0.9" fill="#FFFFFF" opacity="0.7"/>
        `;
        mouth = `<polygon points="46,56 54,56 50,64.5" fill="#FFA928" stroke="#1F1B3A" stroke-width="2" stroke-linejoin="round"/>`;
      } else if (a.type === 'unicorn') {
        back = `
          <polygon points="26,42 22,25 38,34" fill="url(#${uid}_ear)" stroke="#1F1B3A" stroke-width="2.3"/>
          <polygon points="74,42 78,25 62,34" fill="url(#${uid}_ear)" stroke="#1F1B3A" stroke-width="2.3"/>
          <polygon points="45,32 50,9 55,32" fill="#FFD447" stroke="#1F1B3A" stroke-width="2.3" stroke-linejoin="round"/>
          <line x1="47" y1="24" x2="53" y2="21" stroke="#E09B1B" stroke-width="1.6" stroke-linecap="round"/>
          <line x1="48" y1="18" x2="52" y2="16" stroke="#E09B1B" stroke-width="1.6" stroke-linecap="round"/>
        `;
        details = `
          <path d="M35 33 Q43 27 49 34 Q42 38 35 33 Z" fill="#C59BFF" stroke="#1F1B3A" stroke-width="1.8"/>
          <ellipse cx="50" cy="64" rx="14.5" ry="9.2" fill="url(#${uid}_muzzle)"/>
        `;
      } else if (a.type === 'dragon') {
        back = `
          <polygon points="32,34 25,17 40,29" fill="#FFD147" stroke="#1F1B3A" stroke-width="2.3" stroke-linejoin="round"/>
          <polygon points="68,34 75,17 60,29" fill="#FFD147" stroke="#1F1B3A" stroke-width="2.3" stroke-linejoin="round"/>
          <path d="M21 48 L15 44 L19 54 Z" fill="#22A873" stroke="#1F1B3A" stroke-width="1.8"/>
          <path d="M79 48 L85 44 L81 54 Z" fill="#22A873" stroke="#1F1B3A" stroke-width="1.8"/>
        `;
        details = `<ellipse cx="50" cy="64" rx="14.5" ry="9.2" fill="url(#${uid}_muzzle)"/>`;
        mouth = `
          <circle cx="46" cy="59" r="1.6" fill="${a.nose}"/><circle cx="54" cy="59" r="1.6" fill="${a.nose}"/>
          <path d="M42 65 Q50 70 58 65" fill="none" stroke="#1F1B3A" stroke-width="2.2" stroke-linecap="round"/>
        `;
      } else if (a.type === 'octopus') {
        back = `
          <circle cx="29" cy="74" r="6.8" fill="url(#${uid}_ear)" stroke="#1F1B3A" stroke-width="2.2"/>
          <circle cx="43" cy="77" r="6.8" fill="url(#${uid}_ear)" stroke="#1F1B3A" stroke-width="2.2"/>
          <circle cx="57" cy="77" r="6.8" fill="url(#${uid}_ear)" stroke="#1F1B3A" stroke-width="2.2"/>
          <circle cx="71" cy="74" r="6.8" fill="url(#${uid}_ear)" stroke="#1F1B3A" stroke-width="2.2"/>
          <circle cx="29" cy="75" r="2" fill="#FFD1D8"/><circle cx="43" cy="78" r="2" fill="#FFD1D8"/>
          <circle cx="57" cy="78" r="2" fill="#FFD1D8"/><circle cx="71" cy="75" r="2" fill="#FFD1D8"/>
        `;
        details = `<circle cx="34" cy="39" r="2.2" fill="#FFFFFF" opacity="0.35"/><circle cx="40" cy="36" r="1.3" fill="#FFFFFF" opacity="0.35"/>`;
        mouth = `<circle cx="50" cy="62" r="3.6" fill="#1F1B3A"/><ellipse cx="49" cy="61" rx="1.2" ry="0.8" fill="#FF8FA3"/>`;
      } else if (a.type === 'turtle') {
        back = `
          <circle cx="50" cy="57" r="30.5" fill="url(#${uid}_ear)" stroke="#1F1B3A" stroke-width="2.4"/>
          <path d="M26 42 L35 45 M74 42 L65 45 M24 64 L34 62 M76 64 L66 62" stroke="#166E3B" stroke-width="2" stroke-linecap="round"/>
        `;
        details = `<ellipse cx="50" cy="63" rx="14" ry="8.5" fill="url(#${uid}_muzzle)" opacity="0.75"/>`;
        mouth = `
          <circle cx="47" cy="58" r="1.3" fill="${a.nose}"/><circle cx="53" cy="58" r="1.3" fill="${a.nose}"/>
          <path d="M43 64 Q50 69 57 64" fill="none" stroke="#1F1B3A" stroke-width="2.2" stroke-linecap="round"/>
        `;
      }

      const shadow = `<ellipse cx="50" cy="79" rx="22" ry="4" fill="#1F1B3A" opacity="0.16"/>`;
      const rim = `<path d="M29 66 Q50 77 71 66" fill="none" stroke="#FFFFFF" stroke-width="1.6" opacity="0.28" stroke-linecap="round"/>`;
      const cheeks = `<ellipse cx="29" cy="58" rx="4.6" ry="2.6" fill="#FF6B8B" opacity="0.48"/><ellipse cx="71" cy="58" rx="4.6" ry="2.6" fill="#FF6B8B" opacity="0.48"/>`;
      const gloss = `<ellipse cx="41" cy="36" rx="11.5" ry="4.6" fill="#FFFFFF" opacity="0.36" transform="rotate(-12 41 36)"/>`;

      return `
        <defs>
          <radialGradient id="${uid}_face" cx="35%" cy="26%" r="74%">
            <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.48"/>
            <stop offset="38%" stop-color="${a.face}"/>
            <stop offset="100%" stop-color="${a.faceDark}"/>
          </radialGradient>
          <radialGradient id="${uid}_ear" cx="35%" cy="25%" r="75%">
            <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.32"/>
            <stop offset="45%" stop-color="${a.ear}"/>
            <stop offset="100%" stop-color="${a.earDark}"/>
          </radialGradient>
          <radialGradient id="${uid}_muzzle" cx="42%" cy="30%" r="70%">
            <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.55"/>
            <stop offset="55%" stop-color="${a.muzzle}"/>
            <stop offset="100%" stop-color="${a.muzzle}"/>
          </radialGradient>
        </defs>
        ${shadow}${back}${head}${details}${rim}${cheeks}${eyes}${mouth}${gloss}
      `;
    }

    // 15 3D High-Detail Accessories: 👑 🎩 🧢 🎓 👓 🕶️ 🎧 🎀 🧣 🎒 ⛑️ 🌸 🍌 🍕 🦆

    export function accessorySvgMarkup(accIdx: number): string {
      const uid = `acc${accIdx}_${String(accIdx)}`;
      switch (accIdx) {
        case 0: // 👑 3D Crown
          return `<g>
            <defs>
              <linearGradient id="${uid}_g" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#FFF5A8"/><stop offset="45%" stop-color="#FFC93C"/><stop offset="100%" stop-color="#B87A00"/>
              </linearGradient>
            </defs>
            <polygon points="33,31 32,14 43,23 50,10 57,23 68,14 67,31" fill="#A36B00"/>
            <polygon points="31,32 28,12 41,22 50,8 59,22 72,12 69,32" fill="url(#${uid}_g)" stroke="#1F1B3A" stroke-width="2.4" stroke-linejoin="round"/>
            <rect x="31" y="28" width="38" height="4.5" rx="2" fill="#E09B00" stroke="#1F1B3A" stroke-width="2"/>
            <circle cx="50" cy="21.5" r="3.2" fill="#FF3B6B" stroke="#1F1B3A" stroke-width="1.3"/>
            <circle cx="49" cy="20.5" r="1" fill="#FFFFFF"/>
            <circle cx="38" cy="24" r="2.4" fill="#2ED3A7" stroke="#1F1B3A" stroke-width="1.2"/>
            <circle cx="62" cy="24" r="2.4" fill="#6C4CF1" stroke="#1F1B3A" stroke-width="1.2"/>
          </g>`;
        case 1: // 🎩 3D Top Hat
          return `<g>
            <defs>
              <linearGradient id="${uid}_h" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="#4A4278"/><stop offset="45%" stop-color="#282247"/><stop offset="100%" stop-color="#120E24"/>
              </linearGradient>
            </defs>
            <ellipse cx="50" cy="29.5" rx="27" ry="4" fill="#1F1B3A" opacity="0.25"/>
            <rect x="33" y="8" width="34" height="20" rx="4" fill="url(#${uid}_h)" stroke="#1F1B3A" stroke-width="2.4"/>
            <ellipse cx="50" cy="9.5" rx="14" ry="2.2" fill="#665C9E" opacity="0.5"/>
            <rect x="33" y="20.5" width="34" height="5.5" fill="#6C4CF1" stroke="#1F1B3A" stroke-width="1.5"/>
            <line x1="36" y1="22.2" x2="54" y2="22.2" stroke="#FFFFFF" stroke-width="1.4" opacity="0.55" stroke-linecap="round"/>
            <rect x="23" y="26" width="54" height="6" rx="3" fill="url(#${uid}_h)" stroke="#1F1B3A" stroke-width="2.2"/>
          </g>`;
        case 2: // 🧢 3D Cap
          return `<g>
            <defs>
              <radialGradient id="${uid}_c" cx="35%" cy="30%" r="75%">
                <stop offset="0%" stop-color="#7CC2FF"/><stop offset="50%" stop-color="#2D7BE0"/><stop offset="100%" stop-color="#164A96"/>
              </radialGradient>
            </defs>
            <path d="M26 32 C26 13 74 13 74 32 Z" fill="url(#${uid}_c)" stroke="#1F1B3A" stroke-width="2.4"/>
            <circle cx="50" cy="14.5" r="2.6" fill="#164A96" stroke="#1F1B3A" stroke-width="1.6"/>
            <path d="M50 17 Q42 24 41 31" fill="none" stroke="#164A96" stroke-width="1.4" opacity="0.6"/>
            <path d="M50 17 Q58 24 59 31" fill="none" stroke="#164A96" stroke-width="1.4" opacity="0.6"/>
            <path d="M26 31 Q55 26 84 34 Q68 39 47 34 Z" fill="#1D5EB8" stroke="#1F1B3A" stroke-width="2.3"/>
            <path d="M40 31.5 Q62 30 76 34" fill="none" stroke="#FFFFFF" stroke-width="1.4" opacity="0.4" stroke-linecap="round"/>
          </g>`;
        case 3: // 🎓 3D Grad Cap
          return `<g>
            <defs>
              <linearGradient id="${uid}_g" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#4A4278"/><stop offset="60%" stop-color="#262042"/><stop offset="100%" stop-color="#120E24"/>
              </linearGradient>
            </defs>
            <path d="M32 25 V33 Q50 37 68 33 V25 Z" fill="#1A1633" stroke="#1F1B3A" stroke-width="2.2"/>
            <polygon points="50,9 20,21 50,33 80,21" fill="url(#${uid}_g)" stroke="#1F1B3A" stroke-width="2.4" stroke-linejoin="round"/>
            <line x1="28" y1="20" x2="50" y2="12" stroke="#FFFFFF" stroke-width="1.4" opacity="0.35" stroke-linecap="round"/>
            <circle cx="50" cy="21" r="2.6" fill="#FFC93C" stroke="#1F1B3A" stroke-width="1.5"/>
            <path d="M51 21 L74 24 L74 38" fill="none" stroke="#FFC93C" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
            <polygon points="71,37 77,37 78,44 70,44" fill="#FFC93C" stroke="#1F1B3A" stroke-width="1.6" stroke-linejoin="round"/>
          </g>`;
        case 4: // 👓 3D Glasses
          return `<g>
            <defs>
              <linearGradient id="${uid}_gl" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.72"/><stop offset="50%" stop-color="#8ECAFF" stop-opacity="0.32"/><stop offset="100%" stop-color="#4C9BF1" stop-opacity="0.45"/>
              </linearGradient>
            </defs>
            <circle cx="39" cy="51" r="9.5" fill="#1F1B3A" opacity="0.16"/>
            <circle cx="61" cy="51" r="9.5" fill="#1F1B3A" opacity="0.16"/>
            <circle cx="39" cy="50" r="9.2" fill="url(#${uid}_gl)" stroke="#1F1B3A" stroke-width="3"/>
            <circle cx="61" cy="50" r="9.2" fill="url(#${uid}_gl)" stroke="#1F1B3A" stroke-width="3"/>
            <path d="M48 49 Q50 47 52 49" fill="none" stroke="#1F1B3A" stroke-width="3" stroke-linecap="round"/>
            <line x1="33" y1="46" x2="38" y2="53" stroke="#FFFFFF" stroke-width="2" opacity="0.8" stroke-linecap="round"/>
            <line x1="55" y1="46" x2="60" y2="53" stroke="#FFFFFF" stroke-width="2" opacity="0.8" stroke-linecap="round"/>
          </g>`;
        case 5: // 🕶️ 3D Sunglasses
          return `<g>
            <defs>
              <linearGradient id="${uid}_sg" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#4A4278"/><stop offset="45%" stop-color="#1F1B3A"/><stop offset="100%" stop-color="#0C091C"/>
              </linearGradient>
            </defs>
            <rect x="26.5" y="42" width="21" height="15" rx="5.5" fill="url(#${uid}_sg)" stroke="#1F1B3A" stroke-width="2.4"/>
            <rect x="52.5" y="42" width="21" height="15" rx="5.5" fill="url(#${uid}_sg)" stroke="#1F1B3A" stroke-width="2.4"/>
            <path d="M47 47 Q50 45 53 47" fill="none" stroke="#1F1B3A" stroke-width="3.2" stroke-linecap="round"/>
            <line x1="30" y1="45" x2="35" y2="53" stroke="#7DEACA" stroke-width="2.2" opacity="0.75" stroke-linecap="round"/>
            <line x1="36" y1="45" x2="39" y2="49.5" stroke="#FFFFFF" stroke-width="1.6" opacity="0.85" stroke-linecap="round"/>
            <line x1="56" y1="45" x2="61" y2="53" stroke="#7DEACA" stroke-width="2.2" opacity="0.75" stroke-linecap="round"/>
            <line x1="62" y1="45" x2="65" y2="49.5" stroke="#FFFFFF" stroke-width="1.6" opacity="0.85" stroke-linecap="round"/>
          </g>`;
        case 6: // 🎧 3D Headphones
          return `<g>
            <defs>
              <linearGradient id="${uid}_hp" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#9A7BFF"/><stop offset="50%" stop-color="#6C4CF1"/><stop offset="100%" stop-color="#3E1FB8"/>
              </linearGradient>
            </defs>
            <path d="M20 48 C20 19 80 19 80 48" fill="none" stroke="#1F1B3A" stroke-width="9" stroke-linecap="round"/>
            <path d="M20 48 C20 19 80 19 80 48" fill="none" stroke="#FFC93C" stroke-width="5.5" stroke-linecap="round"/>
            <path d="M28 31 Q50 19 72 31" fill="none" stroke="#FFF4B8" stroke-width="1.8" opacity="0.75" stroke-linecap="round"/>
            <rect x="12" y="40" width="12" height="21" rx="6" fill="url(#${uid}_hp)" stroke="#1F1B3A" stroke-width="2.4"/>
            <rect x="15" y="44" width="4" height="12" rx="2" fill="#FFFFFF" opacity="0.35"/>
            <rect x="76" y="40" width="12" height="21" rx="6" fill="url(#${uid}_hp)" stroke="#1F1B3A" stroke-width="2.4"/>
            <rect x="79" y="44" width="4" height="12" rx="2" fill="#FFFFFF" opacity="0.35"/>
          </g>`;
        case 7: // 🎀 3D Ribbon Bow
          return `<g transform="translate(68,26) rotate(16)">
            <defs>
              <radialGradient id="${uid}_bw" cx="35%" cy="30%" r="75%">
                <stop offset="0%" stop-color="#FFB3C6"/><stop offset="50%" stop-color="#FF477E"/><stop offset="100%" stop-color="#B81D4E"/>
              </radialGradient>
            </defs>
            <path d="M0,0 L-13,-8 Q-15,0 -13,8 Z" fill="url(#${uid}_bw)" stroke="#1F1B3A" stroke-width="2.2" stroke-linejoin="round"/>
            <path d="M0,0 L13,-8 Q15,0 13,8 Z" fill="url(#${uid}_bw)" stroke="#1F1B3A" stroke-width="2.2" stroke-linejoin="round"/>
            <line x1="-4" y1="-1" x2="-10" y2="-4" stroke="#FFFFFF" stroke-width="1.4" opacity="0.6" stroke-linecap="round"/>
            <line x1="4" y1="-1" x2="10" y2="-4" stroke="#FFFFFF" stroke-width="1.4" opacity="0.6" stroke-linecap="round"/>
            <circle cx="0" cy="0" r="4.5" fill="#FF85A6" stroke="#1F1B3A" stroke-width="2"/>
            <circle cx="-1" cy="-1.2" r="1.3" fill="#FFFFFF" opacity="0.7"/>
          </g>`;
        case 8: // 🧣 3D Scarf
          return `<g>
            <defs>
              <linearGradient id="${uid}_sc" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#FF8C8C"/><stop offset="50%" stop-color="#FF4D4D"/><stop offset="100%" stop-color="#B81D1D"/>
              </linearGradient>
            </defs>
            <rect x="54" y="75" width="12" height="16" rx="4" fill="url(#${uid}_sc)" stroke="#1F1B3A" stroke-width="2.3"/>
            <line x1="57" y1="90" x2="57" y2="94" stroke="#FFC93C" stroke-width="2" stroke-linecap="round"/>
            <line x1="63" y1="90" x2="63" y2="94" stroke="#FFC93C" stroke-width="2" stroke-linecap="round"/>
            <rect x="26" y="69" width="48" height="12" rx="6" fill="url(#${uid}_sc)" stroke="#1F1B3A" stroke-width="2.4"/>
            <line x1="36" y1="70.5" x2="36" y2="79.5" stroke="#FFC93C" stroke-width="3.2"/>
            <line x1="47" y1="70.5" x2="47" y2="79.5" stroke="#FFC93C" stroke-width="3.2"/>
            <line x1="31" y1="72" x2="65" y2="72" stroke="#FFFFFF" stroke-width="1.5" opacity="0.4" stroke-linecap="round"/>
          </g>`;
        case 9: // 🎒 3D Backpack
          return `<g>
            <defs>
              <linearGradient id="${uid}_bp" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#9A7BFF"/><stop offset="50%" stop-color="#6C4CF1"/><stop offset="100%" stop-color="#3E1FB8"/>
              </linearGradient>
            </defs>
            <path d="M74 54 Q78 48 82 54" fill="none" stroke="#1F1B3A" stroke-width="2.4" stroke-linecap="round"/>
            <rect x="69" y="54" width="19" height="25" rx="6.5" fill="url(#${uid}_bp)" stroke="#1F1B3A" stroke-width="2.4"/>
            <rect x="72.5" y="62" width="12" height="10" rx="3.5" fill="#FFC93C" stroke="#1F1B3A" stroke-width="1.9"/>
            <line x1="74" y1="65" x2="83" y2="65" stroke="#B87A00" stroke-width="1.6" stroke-linecap="round"/>
            <line x1="72" y1="57" x2="82" y2="57" stroke="#FFFFFF" stroke-width="1.6" opacity="0.45" stroke-linecap="round"/>
          </g>`;
        case 10: // ⛑️ 3D Helmet
          return `<g>
            <defs>
              <radialGradient id="${uid}_hm" cx="35%" cy="28%" r="72%">
                <stop offset="0%" stop-color="#FF9494"/><stop offset="45%" stop-color="#FF3D3D"/><stop offset="100%" stop-color="#A81414"/>
              </radialGradient>
            </defs>
            <path d="M22 36 C22 13 78 13 78 36 Z" fill="url(#${uid}_hm)" stroke="#1F1B3A" stroke-width="2.5"/>
            <path d="M21 34 H79" stroke="#1F1B3A" stroke-width="3" stroke-linecap="round"/>
            <path d="M30 24 Q38 17 48 17" fill="none" stroke="#FFFFFF" stroke-width="2.2" opacity="0.55" stroke-linecap="round"/>
            <rect x="44" y="18" width="12" height="12" rx="3" fill="#FFFFFF" stroke="#1F1B3A" stroke-width="1.9"/>
            <path d="M50 21 V27 M47 24 H53" stroke="#FF3D3D" stroke-width="2.5" stroke-linecap="round"/>
          </g>`;
        case 11: // 🌸 3D Flower
          return `<g transform="translate(70,27)">
            <defs>
              <radialGradient id="${uid}_fl" cx="35%" cy="30%" r="75%">
                <stop offset="0%" stop-color="#FFE0EC"/><stop offset="55%" stop-color="#FF7EB3"/><stop offset="100%" stop-color="#C93472"/>
              </radialGradient>
            </defs>
            <circle cx="0" cy="-7" r="5.8" fill="url(#${uid}_fl)" stroke="#1F1B3A" stroke-width="2"/>
            <circle cx="7" cy="-2" r="5.8" fill="url(#${uid}_fl)" stroke="#1F1B3A" stroke-width="2"/>
            <circle cx="4.5" cy="6" r="5.8" fill="url(#${uid}_fl)" stroke="#1F1B3A" stroke-width="2"/>
            <circle cx="-4.5" cy="6" r="5.8" fill="url(#${uid}_fl)" stroke="#1F1B3A" stroke-width="2"/>
            <circle cx="-7" cy="-2" r="5.8" fill="url(#${uid}_fl)" stroke="#1F1B3A" stroke-width="2"/>
            <circle cx="0" cy="0" r="4.4" fill="#FFC93C" stroke="#1F1B3A" stroke-width="1.9"/>
            <circle cx="-1.2" cy="-1.2" r="1.3" fill="#FFFFFF" opacity="0.75"/>
          </g>`;
        case 12: // 🍌 3D Banana
          return `<g transform="rotate(-14 50 20)">
            <defs>
              <linearGradient id="${uid}_bn" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#FFF59E"/><stop offset="50%" stop-color="#FFD633"/><stop offset="100%" stop-color="#C98A00"/>
              </linearGradient>
            </defs>
            <path d="M28 25 Q50 37 73 19 Q56 11 28 25 Z" fill="url(#${uid}_bn)" stroke="#1F1B3A" stroke-width="2.4" stroke-linejoin="round"/>
            <path d="M36 23 Q52 27 66 19" fill="none" stroke="#FFFFFF" stroke-width="1.7" opacity="0.65" stroke-linecap="round"/>
            <circle cx="72.5" cy="19" r="2.2" fill="#5E3A14" stroke="#1F1B3A" stroke-width="1.2"/>
          </g>`;
        case 13: // 🍕 3D Pizza
          return `<g transform="rotate(12 50 22)">
            <defs>
              <linearGradient id="${uid}_pz" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#FFE680"/><stop offset="55%" stop-color="#FFC233"/><stop offset="100%" stop-color="#D98B00"/>
              </linearGradient>
            </defs>
            <polygon points="50,6 34,30 66,30" fill="url(#${uid}_pz)" stroke="#1F1B3A" stroke-width="2.3" stroke-linejoin="round"/>
            <rect x="33" y="26" width="34" height="6" rx="3" fill="#D9822B" stroke="#1F1B3A" stroke-width="2"/>
            <line x1="36" y1="28" x2="62" y2="28" stroke="#FFE0A3" stroke-width="1.3" opacity="0.6" stroke-linecap="round"/>
            <circle cx="47" cy="19.5" r="2.8" fill="#E63946" stroke="#1F1B3A" stroke-width="1"/>
            <circle cx="55" cy="22" r="2.5" fill="#E63946" stroke="#1F1B3A" stroke-width="1"/>
            <circle cx="46.2" cy="18.7" r="0.8" fill="#FFFFFF" opacity="0.7"/>
          </g>`;
        case 14: // 🦆 3D Duck
          return `<g>
            <defs>
              <radialGradient id="${uid}_dk" cx="35%" cy="30%" r="72%">
                <stop offset="0%" stop-color="#FFF59E"/><stop offset="50%" stop-color="#FFD633"/><stop offset="100%" stop-color="#D19100"/>
              </radialGradient>
            </defs>
            <ellipse cx="48" cy="23" rx="11.5" ry="8.2" fill="url(#${uid}_dk)" stroke="#1F1B3A" stroke-width="2.3"/>
            <path d="M42 22 Q48 26 53 21" fill="none" stroke="#D19100" stroke-width="1.8" stroke-linecap="round"/>
            <circle cx="55" cy="14" r="6.8" fill="url(#${uid}_dk)" stroke="#1F1B3A" stroke-width="2.3"/>
            <polygon points="61,13 69,15.5 61,18" fill="#FF7B1C" stroke="#1F1B3A" stroke-width="1.8" stroke-linejoin="round"/>
            <circle cx="56.5" cy="13" r="1.5" fill="#1F1B3A"/>
            <circle cx="56" cy="12.4" r="0.6" fill="#FFFFFF"/>
          </g>`;
        default:
          return '';
      }
    }


export function avatarBadgeMarkup(animalIdx: number, accessoryIdx: number): string {
  const a = Number.isInteger(animalIdx) && animalIdx >= 0 && animalIdx < AVATAR_ANIMALS_COUNT ? animalIdx : DEFAULT_AVATAR.animal;
  const acc = Number.isInteger(accessoryIdx) && accessoryIdx >= -1 && accessoryIdx < AVATAR_ACCESSORIES_COUNT ? accessoryIdx : -1;
  return `<svg viewBox="0 0 100 100" class="w-full h-full overflow-visible" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${animalSvgMarkup(a)}${acc >= 0 ? accessorySvgMarkup(acc) : ''}</svg>`;
}
