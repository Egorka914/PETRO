window.siteConfig = {
  contacts: { phone: '', email: '', telegram: '' },
  prices: {
    demo: true,
    web: {
      base: { landing: 18000, company: 34000, catalog: 45000, shop: 65000, app: 80000 },
      page: 2500, design: 12000, payment: 10000, crm: 12000, extra: 8000, urgent: 1.25
    },
    cctv: {
      base: { home: 3000, office: 4500, store: 5000, other: 5000 },
      camera: { indoor: 5500, outdoor: 7000, mixed: 6300 },
      cable: 110, record: 8500, remote: 2500
    }
  },
  projects: [
    { type: 'web', title: 'Сайт сервисной компании', text: 'Страницы услуг, каталог и форма обращения.', demo: true },
    { type: 'repair', title: 'Диагностика игрового ПК', text: 'Карточка проекта с описанием неисправности и выполненных работ.', demo: true },
    { type: 'security', title: 'Камеры для загородного дома', text: 'Схема размещения камер и удалённый просмотр.', demo: true }
  ],
  reviews: []
};
