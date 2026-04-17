import type { Lesson, Achievement } from "@shared/schema";

export const lessons: Lesson[] = [
  {
    "id": 1,
    "number": 7,
    "title": "Урок 7. Предлоги места, направления и дейктика",
    "titleId": "Pelajaran 7",
    "description": "Темы: di, ke, dari, pada, di antara, di atas, .... Лексика: дом, комната, мебель, домашние предметы, .... 3 упражнения, 50 заданий.",
    "exercises": [
      {
        "id": 103,
        "title": "Предлоги места и направления",
        "description": "Вставьте вместо точек предлоги di, ke, dari, pada или предложные сочетания di antara, di atas, di dalam, di belakang, di bawah, di luar, di depan, di dekat.",
        "type": "fill_blank",
        "items": [
          {
            "id": 103001,
            "prompt": "___ méja ada gelas, mangkuk, cangkir, séndok dan piring.",
            "expectedAnswers": [
              "di atas"
            ]
          },
          {
            "id": 103002,
            "prompt": "Buku-buku, majalah-majalah, kamus-kamus, dan kertas ada ___ lemari.",
            "expectedAnswers": [
              "di dalam"
            ]
          },
          {
            "id": 103003,
            "prompt": "___ jendéla ada apa?",
            "expectedAnswers": [
              "di dekat"
            ]
          },
          {
            "id": 103004,
            "prompt": "Karpét ada ___ lantai dan di dinding.",
            "expectedAnswers": [
              "di"
            ]
          },
          {
            "id": 103005,
            "prompt": "Karpét ada di lantai dan ___ dinding.",
            "expectedAnswers": [
              "di"
            ]
          },
          {
            "id": 103006,
            "prompt": "___ pintu rumah Anda ada apa?",
            "expectedAnswers": [
              "di depan"
            ]
          },
          {
            "id": 103007,
            "prompt": "___ méja tempat sampah.",
            "expectedAnswers": [
              "di bawah"
            ]
          },
          {
            "id": 103008,
            "prompt": "Surat itu ada ___ku.",
            "expectedAnswers": [
              "pada"
            ],
            "explanation": "В этом упражнении проверяется только пропущенная часть перед уже данным 'ku'."
          },
          {
            "id": 103009,
            "prompt": "Majalahmu itu ada ___ laci méja sana.",
            "expectedAnswers": [
              "di dalam"
            ]
          },
          {
            "id": 103010,
            "prompt": "Pohon jambu dan nangka ada ___ rumahnya.",
            "expectedAnswers": [
              "di luar"
            ]
          },
          {
            "id": 103011,
            "prompt": "Kakék duduk ___ ruang tengah.",
            "expectedAnswers": [
              "di"
            ]
          },
          {
            "id": 103012,
            "prompt": "Kalian pergi ___ gunung dan danau.",
            "expectedAnswers": [
              "ke"
            ]
          },
          {
            "id": 103013,
            "prompt": "Aku pergi ___ rumah.",
            "expectedAnswers": [
              "ke"
            ]
          },
          {
            "id": 103014,
            "prompt": "___ rumah ada pohon pepaya.",
            "expectedAnswers": [
              "di luar"
            ]
          },
          {
            "id": 103015,
            "prompt": "___ sungai ada pabrik mobil.",
            "expectedAnswers": [
              "di dekat"
            ]
          },
          {
            "id": 103016,
            "prompt": "Murid-murid pulang ___ sekolah.",
            "expectedAnswers": [
              "dari"
            ]
          },
          {
            "id": 103017,
            "prompt": "Ibu dan ayah datang ___ kampung.",
            "expectedAnswers": [
              "dari"
            ]
          },
          {
            "id": 103018,
            "prompt": "Gubuk itu ada ___ hutan dan danau.",
            "expectedAnswers": [
              "di antara"
            ]
          },
          {
            "id": 103019,
            "prompt": "Ada apa ___ toko dan pasar?",
            "expectedAnswers": [
              "di antara"
            ]
          },
          {
            "id": 103020,
            "prompt": "Cucu duduk ___ méja.",
            "expectedAnswers": [
              "di dekat"
            ]
          },
          {
            "id": 103021,
            "prompt": "Kamus bahasa Rusia-Indonésia ada ___ buku dan majalah-majalah.",
            "expectedAnswers": [
              "di antara"
            ]
          },
          {
            "id": 103022,
            "prompt": "___ dapur nénék minum téh.",
            "expectedAnswers": [
              "di"
            ]
          },
          {
            "id": 103023,
            "prompt": "___ ruang tengah kakék minum kopi.",
            "expectedAnswers": [
              "di"
            ]
          },
          {
            "id": 103024,
            "prompt": "Kerbau dan bangau ___ padang.",
            "expectedAnswers": [
              "di"
            ]
          }
        ]
      },
      {
        "id": 104,
        "title": "Sini, situ, sana",
        "description": "Вставьте вместо точек слова sini, situ, sana или их сочетания с предлогами di, ke, dari.",
        "type": "fill_blank",
        "items": [
          {
            "id": 104001,
            "prompt": "Beliau pergi ___.",
            "expectedAnswers": [
              "ke sana"
            ],
            "promptPrefix": "туда"
          },
          {
            "id": 104002,
            "prompt": "Adikku pulang ___.",
            "expectedAnswers": [
              "dari sana"
            ],
            "promptPrefix": "оттуда"
          },
          {
            "id": 104003,
            "prompt": "Tas Anda ada ___.",
            "expectedAnswers": [
              "di sini"
            ],
            "promptPrefix": "здесь"
          },
          {
            "id": 104004,
            "prompt": "Dia tinggal ___.",
            "expectedAnswers": [
              "di sana"
            ],
            "promptPrefix": "там, далеко от обоих собеседников"
          },
          {
            "id": 104005,
            "prompt": "Kamus bahasa Rusia-Indonésia ada ___ di dekat méjamu.",
            "expectedAnswers": [
              "di situ",
              "di sana"
            ],
            "promptPrefix": "там, рядом с твоим столом",
            "hint": "Здесь место соотнесено со столом собеседника."
          },
          {
            "id": 104006,
            "prompt": "Murid-murid itu datang dari sekolah ___.",
            "expectedAnswers": [
              "sana",
              "situ"
            ],
            "promptPrefix": "оттуда"
          },
          {
            "id": 104007,
            "prompt": "Di dalam lemari ___ ada cangkir, piring, mangkuk, séndok, dan gelas.",
            "expectedAnswers": [
              "sini"
            ],
            "promptPrefix": "здесь, в этом шкафу"
          },
          {
            "id": 104008,
            "prompt": "Dia tinggal di rumah ___ di belakang rumahmu.",
            "expectedAnswers": [
              "situ",
              "sana"
            ],
            "promptPrefix": "там, рядом с твоим домом",
            "hint": "Контекст привязан к дому собеседника, поэтому допустим ответ с 'situ'."
          },
          {
            "id": 104009,
            "prompt": "Meréka tinggal di rumah ___.",
            "expectedAnswers": [
              "sana"
            ],
            "promptPrefix": "там"
          },
          {
            "id": 104010,
            "prompt": "Kerbau ini di padang ___.",
            "expectedAnswers": [
              "sini"
            ],
            "promptPrefix": "здесь"
          }
        ]
      },
      {
        "id": 105,
        "title": "Di mana, ke mana, dari mana",
        "description": "Вставьте вместо точек предлоги di, ke, dari или их сочетания с вопросительным словом mana.",
        "type": "fill_blank",
        "items": [
          {
            "id": 105001,
            "prompt": "___ orang itu datang?",
            "expectedAnswers": [
              "dari mana"
            ]
          },
          {
            "id": 105002,
            "prompt": "Orang itu datang ___ kota Bogor.",
            "expectedAnswers": [
              "dari"
            ]
          },
          {
            "id": 105003,
            "prompt": "___ pergi ayahmu?",
            "expectedAnswers": [
              "ke mana"
            ]
          },
          {
            "id": 105004,
            "prompt": "Ayahku pergi ___ Jepang.",
            "expectedAnswers": [
              "ke"
            ]
          },
          {
            "id": 105005,
            "prompt": "___ kakék dan nénék?",
            "expectedAnswers": [
              "di mana"
            ]
          },
          {
            "id": 105006,
            "prompt": "___ kamu tinggal?",
            "expectedAnswers": [
              "di mana"
            ]
          },
          {
            "id": 105007,
            "prompt": "___ kakak dan adik pergi?",
            "expectedAnswers": [
              "ke mana"
            ]
          },
          {
            "id": 105008,
            "prompt": "___ ada padang luas?",
            "expectedAnswers": [
              "di mana"
            ]
          },
          {
            "id": 105009,
            "prompt": "___ ada gubuk?",
            "expectedAnswers": [
              "di mana"
            ]
          },
          {
            "id": 105010,
            "prompt": "___ Anda pulang?",
            "expectedAnswers": [
              "dari mana"
            ]
          },
          {
            "id": 105011,
            "prompt": "___ monyét itu ada?",
            "expectedAnswers": [
              "di mana"
            ]
          },
          {
            "id": 105012,
            "prompt": "___ ada ikan?",
            "expectedAnswers": [
              "di mana"
            ]
          },
          {
            "id": 105013,
            "prompt": "Ikan-ikan ada ___ sungai dan danau.",
            "expectedAnswers": [
              "di"
            ]
          },
          {
            "id": 105014,
            "prompt": "___ nénék dan kakék minum téh dan kopi?",
            "expectedAnswers": [
              "di mana"
            ]
          },
          {
            "id": 105015,
            "prompt": "___ pohon-pohon itu ada?",
            "expectedAnswers": [
              "di mana"
            ]
          },
          {
            "id": 105016,
            "prompt": "Pohon-pohon itu ada ___ antara sungai dan hutan.",
            "expectedAnswers": [
              "di"
            ]
          },
          {
            "id": 105017,
            "prompt": "___ gordén ungu ada?",
            "expectedAnswers": [
              "di mana"
            ]
          }
        ]
      }
    ],
    "totalItems": 51
  }
];

export const allAchievements: Achievement[] = [
  {
    "id": "intro-lesson-07-first-correct",
    "title": "Первый шаг",
    "description": "Дайте первый правильный ответ в уроке 7.",
    "icon": "🎯",
    "trigger": {
      "metric": "correct_answers_total",
      "operator": ">=",
      "target": 1,
      "scope": "global"
    }
  },
  {
    "id": "intro-lesson-07-streak-10",
    "title": "Десять подряд",
    "description": "Дайте десять правильных ответов подряд в выбранном пакете.",
    "icon": "🔥",
    "trigger": {
      "metric": "correct_streak",
      "operator": ">=",
      "target": 10,
      "scope": "global"
    }
  },
  {
    "id": "intro-lesson-07-finish",
    "title": "Урок 7 завершён",
    "description": "Пройдите все интерактивные упражнения в нормализованной версии урока 7.",
    "icon": "📘",
    "trigger": {
      "metric": "lesson_completed",
      "operator": "==",
      "target": 1,
      "scope": "lesson",
      "scopeRefId": 1
    }
  }
];

export function getLesson(id: number): Lesson | undefined {
  return lessons.find((lesson) => lesson.id === id);
}

export function getExercise(lessonId: number, exerciseId: number) {
  const lesson = getLesson(lessonId);
  return lesson?.exercises.find((exercise) => exercise.id === exerciseId);
}
