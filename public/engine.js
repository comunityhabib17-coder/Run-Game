export const vocabulary = [
  ['بَيْتٌ', 'Rumah'], ['كِتَابٌ', 'Buku'], ['قَلَمٌ', 'Pena'], ['مَاءٌ', 'Air'],
  ['شَمْسٌ', 'Matahari'], ['قَمَرٌ', 'Bulan'], ['بَابٌ', 'Pintu'], ['مِفْتَاحٌ', 'Kunci'],
  ['سُوقٌ', 'Pasar'], ['مَدْرَسَةٌ', 'Sekolah'], ['شَجَرَةٌ', 'Pohon'], ['كُرْسِيٌّ', 'Kursi'],
  ['قِطَّةٌ', 'Kucing'], ['سَمَكٌ', 'Ikan'], ['خُبْزٌ', 'Roti'], ['تُفَّاحٌ', 'Apel'],
];
export const viewDistance = 112;
const lanes = [-1, 0, 1];

function shuffle(items, random) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

export class Runner {
  constructor(random = Math.random) {
    this.random = random;
    this.lane = 0;
    this.position = 0;
    this.distance = 0;
    this.jump = 0;
    this.slide = 0;
    this.coins = 0;
    this.correct = 0;
    this.questions = 0;
    this.objects = [];
    this.nextRow = 45;
    this.row = 0;
    this.deck = shuffle(vocabulary, random);
    this.fill();
  }

  get score() {
    return Math.min(1000000, Math.floor(this.distance) + 10 * this.coins + 100 * this.correct);
  }

  get gate() {
    return this.objects.find((object) => object.type === 'gate' && !object.passed);
  }

  move(direction) {
    if (direction === 'left') this.lane = Math.max(-1, this.lane - 1);
    if (direction === 'right') this.lane = Math.min(1, this.lane + 1);
    if (direction === 'jump' && !this.jump && !this.slide) this.jump = 0.74;
    if (direction === 'slide' && !this.slide && !this.jump) this.slide = 0.8;
  }

  fill() {
    while (this.nextRow - this.distance <= viewDistance) {
      const at = this.nextRow;
      const row = this.row++;
      const order = shuffle(lanes, this.random);
      this.nextRow += 29;
      if (row % 8 === 3) {
        if (!this.deck.length) this.deck = shuffle(vocabulary, this.random);
        const answer = this.deck.pop();
        const decoys = shuffle(vocabulary.filter((word) => word !== answer), this.random).slice(0, 2);
        const words = shuffle([answer, ...decoys], this.random);
        this.objects.push({ type: 'gate', at, answer, words });
      } else {
        if (row % 8 !== 2 && row % 8 !== 4) {
          this.objects.push({ type: row % 3 === 1 ? 'bar' : 'crate', at, lane: order[0] });
          if (row > 8 && row % 4 === 1) {
            this.objects.push({ type: row % 3 === 1 ? 'crate' : 'bar', at, lane: order[1] });
          }
        }
        this.objects.push({ type: 'coin', at: at - 5, lane: row === 0 ? 0 : order[2] });
        this.objects.push({ type: 'coin', at: at + 5, lane: row === 0 ? 0 : order[2] });
      }
    }
  }

  step(dt) {
    this.position += (this.lane - this.position) * (1 - Math.exp(-dt * 24));
    this.jump = Math.max(0, this.jump - dt);
    this.slide = Math.max(0, this.slide - dt);
    this.distance += (27 + Math.min(21, this.distance / 85)) * dt;
    this.fill();
    const events = [];
    for (const object of this.objects) {
      if (object.passed || object.at > this.distance) continue;
      object.passed = true;
      if (object.type === 'gate') {
        this.questions++;
        const correct = object.words[this.lane + 1] === object.answer;
        if (correct) this.correct++;
        events.push({ type: 'answer', correct, word: object.answer });
      } else if (object.lane === this.lane) {
        if (object.type === 'coin') {
          this.coins++;
          events.push({ type: 'coin' });
        } else if ((object.type === 'crate' && this.jump < 0.13) || (object.type === 'bar' && !this.slide)) {
          events.push({ type: 'crash', obstacle: object.type });
          break;
        }
      }
    }
    this.objects = this.objects.filter((object) => object.at > this.distance - 8);
    return events;
  }
}
