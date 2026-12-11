(() => {
  const BASE = 'https://asmr.one';
  const API = 'https://api.asmr.one';
  const PAGE_SIZE = 30;
  const TREE_TTL = 10 * 60 * 1000;
  const SUBTITLE_EXT = new Set(['lrc', 'vtt', 'srt', 'ass']);
  const AUDIO_EXT = new Set(['mp3', 'wav', 'flac', 'm4a', 'aac', 'ogg']);
  const VIDEO_EXT = new Set(['mp4', 'webm', 'm4v']);
  const ORDERS = new Set(['create_date', 'dl_count', 'rate_average_2dp', 'review_count', 'release']);
  const FAVORITE_FILTERS = new Set(['marked', 'listening', 'listened', 'replay', 'postponed']);
  const FAVORITE_ORDERS = new Set(['updated_at', 'userRating', 'release', 'dl_count']);
  const TOKEN_KEY = 'auth.token';
  const NAME_KEY = 'auth.name';
  const trees = Park.utils.lruMap(8);
  const waitTurn = Park.utils.rateLimiter(200);

  const copy = {
    'zh-Hant': {
      '我的收藏': '我的收藏', '类型': '類型', '收藏': '收藏', '标记': '標記', '在听': '在聽', '听过': '聽過',
      '重听': '重聽', '稍后': '稍後', '我的评价': '我的評價', '收藏时间': '收藏時間', '发售日': '發售日',
      '用户名': '使用者名稱', '密码': '密碼', 'ASMR Online 账号': 'ASMR Online 帳號',
      '使用 asmr.one 账号登录后可查看收藏与进度': '使用 asmr.one 帳號登入後可查看收藏與進度',
      '请先登录': '請先登入', '登录已失效，请重新登录': '登入已失效，請重新登入',
      '账号或密码错误': '帳號或密碼錯誤', '请输入账号和密码': '請輸入帳號和密碼',
      'DLsite 同人音声在线目录，支持多轨播放与中文字幕': 'DLsite 同人音聲線上目錄，支援多軌播放與中文字幕',
      '热门推荐': '熱門推薦', '最多下载': '最多下載', '评分最高': '評分最高', '有字幕': '有字幕',
      '仅显示带字幕': '僅顯示帶字幕', '下载量': '下載量', '评分': '評分', '评论数': '評論數', '发售时间': '發售時間',
      '声优': '聲優', '社团': '社團', '标签': '標籤',
      '内容不存在或已被删除': '內容不存在或已被刪除', '媒体数据无效': '媒體資料無效',
      '媒体格式不支持': '媒體格式不支援', '此作品没有可播放的音轨': '此作品沒有可播放的音軌',
      '音轨不存在': '音軌不存在', '筛选参数无效': '篩選參數無效',
      '请求过于频繁，请稍后重试': '請求過於頻繁，請稍後重試', '访问受限，请稍后重试': '存取受限，請稍後重試',
      '站点返回 HTTP {status}': '站點傳回 HTTP {status}',
    },
    ja: {
      '我的收藏': 'お気に入り', '类型': '種類', '收藏': 'お気に入り', '标记': 'マーク', '在听': '再生中', '听过': '再生済み',
      '重听': '聴き直し', '稍后': 'あとで', '我的评价': 'マイレビュー', '收藏时间': 'お気に入り登録日', '发售日': '発売日',
      '用户名': 'ユーザー名', '密码': 'パスワード', 'ASMR Online 账号': 'ASMR Online アカウント',
      '使用 asmr.one 账号登录后可查看收藏与进度': 'asmr.one アカウントでログインすると、お気に入りと進捗を表示できます',
      '请先登录': 'ログインしてください', '登录已失效，请重新登录': 'ログインの有効期限が切れました。再度ログインしてください',
      '账号或密码错误': 'アカウントまたはパスワードが正しくありません', '请输入账号和密码': 'アカウントとパスワードを入力してください',
      'DLsite 同人音声在线目录，支持多轨播放与中文字幕': 'DLsiteの同人音声オンライン目録。マルチトラック再生と中国語字幕に対応',
      '热门推荐': '人気のおすすめ', '最多下载': 'ダウンロード数順', '评分最高': '評価が高い順', '有字幕': '字幕あり',
      '仅显示带字幕': '字幕ありのみ表示', '下载量': 'ダウンロード数', '评分': '評価', '评论数': 'レビュー数', '发售时间': '発売日',
      '声优': '声優', '社团': 'サークル', '标签': 'タグ',
      '内容不存在或已被删除': 'コンテンツが見つからないか削除されています', '媒体数据无效': 'メディアデータが無効です',
      '媒体格式不支持': 'メディア形式に対応していません', '此作品没有可播放的音轨': 'この作品には再生できるトラックがありません',
      '音轨不存在': 'トラックが見つかりません', '筛选参数无效': 'フィルター条件が無効です',
      '请求过于频繁，请稍后重试': 'リクエストが多すぎます。しばらくしてから再試行してください',
      '访问受限，请稍后重试': 'アクセスが制限されています。しばらくしてから再試行してください',
      '站点返回 HTTP {status}': 'サイトが HTTP {status} を返しました',
    },
    ko: {
      '我的收藏': '내 즐겨찾기', '类型': '종류', '收藏': '즐겨찾기', '标记': '표시', '在听': '듣는 중', '听过': '들은 작품',
      '重听': '다시 듣기', '稍后': '나중에', '我的评价': '내 리뷰', '收藏时间': '즐겨찾기한 날짜', '发售日': '발매일',
      '用户名': '사용자 이름', '密码': '비밀번호', 'ASMR Online 账号': 'ASMR Online 계정',
      '使用 asmr.one 账号登录后可查看收藏与进度': 'asmr.one 계정으로 로그인하면 즐겨찾기와 진행 상황을 볼 수 있습니다',
      '请先登录': '먼저 로그인하세요', '登录已失效，请重新登录': '로그인이 만료되었습니다. 다시 로그인하세요',
      '账号或密码错误': '계정 또는 비밀번호가 올바르지 않습니다', '请输入账号和密码': '계정과 비밀번호를 입력하세요',
      'DLsite 同人音声在线目录，支持多轨播放与中文字幕': 'DLsite 동인 음성 온라인 목록, 다중 트랙 재생과 중국어 자막 지원',
      '热门推荐': '인기 추천', '最多下载': '다운로드 순', '评分最高': '평점 높은 순', '有字幕': '자막 있음',
      '仅显示带字幕': '자막 있는 항목만', '下载量': '다운로드 수', '评分': '평점', '评论数': '리뷰 수', '发售时间': '발매일',
      '声优': '성우', '社团': '서클', '标签': '태그',
      '内容不存在或已被删除': '콘텐츠가 없거나 삭제되었습니다', '媒体数据无效': '미디어 데이터가 올바르지 않습니다',
      '媒体格式不支持': '지원하지 않는 미디어 형식입니다', '此作品没有可播放的音轨': '이 작품에는 재생 가능한 트랙이 없습니다',
      '音轨不存在': '트랙을 찾을 수 없습니다', '筛选参数无效': '필터 매개변수가 올바르지 않습니다',
      '请求过于频繁，请稍后重试': '요청이 너무 많습니다. 잠시 후 다시 시도하세요',
      '访问受限，请稍后重试': '접근이 제한되었습니다. 잠시 후 다시 시도하세요',
      '站点返回 HTTP {status}': '사이트가 HTTP {status}를 반환했습니다',
    },
    en: {
      '我的收藏': 'My favorites', '类型': 'Type', '收藏': 'Favorites', '标记': 'Marked', '在听': 'Listening', '听过': 'Listened',
      '重听': 'Replay', '稍后': 'Later', '我的评价': 'My reviews', '收藏时间': 'Favorited date', '发售日': 'Release date',
      '用户名': 'Username', '密码': 'Password', 'ASMR Online 账号': 'ASMR Online account',
      '使用 asmr.one 账号登录后可查看收藏与进度': 'Sign in with your asmr.one account to view favorites and progress',
      '请先登录': 'Please sign in', '登录已失效，请重新登录': 'Your session has expired, please sign in again',
      '账号或密码错误': 'Incorrect username or password', '请输入账号和密码': 'Enter your username and password',
      'DLsite 同人音声在线目录，支持多轨播放与中文字幕': 'DLsite doujin voice catalog with multi-track playback and Chinese subtitles',
      '热门推荐': 'Popular picks', '最多下载': 'Most downloaded', '评分最高': 'Top rated', '有字幕': 'Subtitled',
      '仅显示带字幕': 'Subtitled only', '下载量': 'Downloads', '评分': 'Rating', '评论数': 'Reviews', '发售时间': 'Release date',
      '声优': 'Voice actors', '社团': 'Circle', '标签': 'Tags',
      '内容不存在或已被删除': 'Content not found or removed', '媒体数据无效': 'Invalid media data',
      '媒体格式不支持': 'Unsupported media format', '此作品没有可播放的音轨': 'This work has no playable tracks',
      '音轨不存在': 'Track not found', '筛选参数无效': 'Invalid filter parameters',
      '请求过于频繁，请稍后重试': 'Too many requests, try again later',
      '访问受限，请稍后重试': 'Access restricted, try again later',
      '站点返回 HTTP {status}': 'The site returned HTTP {status}',
    },
    es: {
      '我的收藏': 'Mis favoritos', '类型': 'Tipo', '收藏': 'Favoritos', '标记': 'Marcados', '在听': 'Escuchando', '听过': 'Escuchados',
      '重听': 'Repetir', '稍后': 'Más tarde', '我的评价': 'Mis reseñas', '收藏时间': 'Fecha de favorito', '发售日': 'Fecha de lanzamiento',
      '用户名': 'Usuario', '密码': 'Contraseña', 'ASMR Online 账号': 'Cuenta de ASMR Online',
      '使用 asmr.one 账号登录后可查看收藏与进度': 'Inicia sesión con tu cuenta de asmr.one para ver favoritos y progreso',
      '请先登录': 'Inicia sesión', '登录已失效，请重新登录': 'La sesión ha caducado, inicia sesión de nuevo',
      '账号或密码错误': 'Usuario o contraseña incorrectos', '请输入账号和密码': 'Introduce tu usuario y contraseña',
      'DLsite 同人音声在线目录，支持多轨播放与中文字幕': 'Catálogo de audios doujin de DLsite con reproducción multipista y subtítulos en chino',
      '热门推荐': 'Recomendados populares', '最多下载': 'Más descargados', '评分最高': 'Mejor valorados', '有字幕': 'Con subtítulos',
      '仅显示带字幕': 'Solo con subtítulos', '下载量': 'Descargas', '评分': 'Valoración', '评论数': 'Reseñas', '发售时间': 'Fecha de lanzamiento',
      '声优': 'Actores de voz', '社团': 'Círculo', '标签': 'Etiquetas',
      '内容不存在或已被删除': 'Contenido no encontrado o eliminado', '媒体数据无效': 'Datos de medios no válidos',
      '媒体格式不支持': 'Formato de medios no compatible', '此作品没有可播放的音轨': 'Esta obra no tiene pistas reproducibles',
      '音轨不存在': 'Pista no encontrada', '筛选参数无效': 'Parámetros de filtro no válidos',
      '请求过于频繁，请稍后重试': 'Demasiadas solicitudes, inténtalo más tarde',
      '访问受限，请稍后重试': 'Acceso restringido, inténtalo más tarde',
      '站点返回 HTTP {status}': 'El sitio devolvió HTTP {status}',
    },
    ru: {
      '我的收藏': 'Избранное', '类型': 'Тип', '收藏': 'Избранное', '标记': 'Отмечено', '在听': 'Слушаю', '听过': 'Прослушано',
      '重听': 'Переслушать', '稍后': 'Позже', '我的评价': 'Мои отзывы', '收藏时间': 'Дата добавления', '发售日': 'Дата выпуска',
      '用户名': 'Имя пользователя', '密码': 'Пароль', 'ASMR Online 账号': 'Аккаунт ASMR Online',
      '使用 asmr.one 账号登录后可查看收藏与进度': 'Войдите в аккаунт asmr.one, чтобы видеть избранное и прогресс',
      '请先登录': 'Войдите', '登录已失效，请重新登录': 'Сеанс истёк, войдите снова',
      '账号或密码错误': 'Неверное имя пользователя или пароль', '请输入账号和密码': 'Введите имя пользователя и пароль',
      'DLsite 同人音声在线目录，支持多轨播放与中文字幕': 'Каталог додзин-аудио DLsite с многодорожечным воспроизведением и китайскими субтитрами',
      '热门推荐': 'Популярные', '最多下载': 'Самые скачиваемые', '评分最高': 'С высоким рейтингом', '有字幕': 'С субтитрами',
      '仅显示带字幕': 'Только с субтитрами', '下载量': 'Скачивания', '评分': 'Рейтинг', '评论数': 'Отзывы', '发售时间': 'Дата выпуска',
      '声优': 'Сэйю', '社团': 'Кружок', '标签': 'Теги',
      '内容不存在或已被删除': 'Содержимое не найдено или удалено', '媒体数据无效': 'Некорректные данные медиа',
      '媒体格式不支持': 'Формат медиа не поддерживается', '此作品没有可播放的音轨': 'В этой работе нет воспроизводимых дорожек',
      '音轨不存在': 'Дорожка не найдена', '筛选参数无效': 'Некорректные параметры фильтра',
      '请求过于频繁，请稍后重试': 'Слишком много запросов, попробуйте позже',
      '访问受限，请稍后重试': 'Доступ ограничен, попробуйте позже',
      '站点返回 HTTP {status}': 'Сайт вернул HTTP {status}',
    },
    ar: {
      '我的收藏': 'المفضلة', '类型': 'النوع', '收藏': 'المفضلة', '标记': 'مُعلّم', '在听': 'قيد الاستماع', '听过': 'تم الاستماع',
      '重听': 'إعادة الاستماع', '稍后': 'لاحقًا', '我的评价': 'مراجعاتي', '收藏时间': 'تاريخ الإضافة', '发售日': 'تاريخ الإصدار',
      '用户名': 'اسم المستخدم', '密码': 'كلمة المرور', 'ASMR Online 账号': 'حساب ASMR Online',
      '使用 asmr.one 账号登录后可查看收藏与进度': 'سجّل الدخول بحساب asmr.one لعرض المفضلة والتقدم',
      '请先登录': 'يرجى تسجيل الدخول', '登录已失效，请重新登录': 'انتهت الجلسة، يرجى تسجيل الدخول مجددًا',
      '账号或密码错误': 'اسم المستخدم أو كلمة المرور غير صحيحة', '请输入账号和密码': 'أدخل اسم المستخدم وكلمة المرور',
      'DLsite 同人音声在线目录，支持多轨播放与中文字幕': 'فهرس صوتيات دوجين من DLsite مع تشغيل متعدد المسارات وترجمات صينية',
      '热门推荐': 'مختارات رائجة', '最多下载': 'الأكثر تنزيلًا', '评分最高': 'الأعلى تقييمًا', '有字幕': 'مع ترجمة',
      '仅显示带字幕': 'مع ترجمة فقط', '下载量': 'التنزيلات', '评分': 'التقييم', '评论数': 'المراجعات', '发售时间': 'تاريخ الإصدار',
      '声优': 'مؤدو الأصوات', '社团': 'الدائرة', '标签': 'الوسوم',
      '内容不存在或已被删除': 'المحتوى غير موجود أو تم حذفه', '媒体数据无效': 'بيانات الوسائط غير صالحة',
      '媒体格式不支持': 'تنسيق الوسائط غير مدعوم', '此作品没有可播放的音轨': 'لا يحتوي هذا العمل على مسارات قابلة للتشغيل',
      '音轨不存在': 'المسار غير موجود', '筛选参数无效': 'معلمات التصفية غير صالحة',
      '请求过于频繁，请稍后重试': 'طلبات كثيرة جدًا، حاول لاحقًا',
      '访问受限，请稍后重试': 'الوصول مقيّد، حاول لاحقًا',
      '站点返回 HTTP {status}': 'أعاد الموقع HTTP {status}',
    },
  };

  const subtitleOption = () => ({key: 'subtitle', label: '仅显示带字幕', type: 'switch', default: false});

  Park.register({
    i18n: copy,
    key: 'asmrone',
    name: 'ASMR Online',
    version: '0.0.3',
    minAppVersion: '0.13.6',
    type: 'voice',
    category: 'asmr',
    color: '#7B5EA7',
    description: 'DLsite 同人音声在线目录，支持多轨播放与中文字幕',
    homepage: BASE,
    domains: ['asmr.one'],
    network: {vpnHint: true},
    media: {mode: 'native', scope: 'session', origin: API, domains: ['kiko-play-niptan.one']},
    imageHeaders: {Referer: BASE + '/'},
    defaultFeed: 'recommend',
    feeds: [
      {key: 'recommend', label: '热门推荐', options: [subtitleOption()]},
      {key: 'new', label: '最新', options: [subtitleOption()]},
      {key: 'popular', label: '最多下载', options: [subtitleOption()]},
      {key: 'rating', label: '评分最高', options: [subtitleOption()]},
      {key: 'subtitle', label: '有字幕', options: [subtitleOption()]},
      {key: 'favorites', label: '我的收藏', options: [
        {key: 'type', label: '类型', type: 'select', default: 'all', values: [
          {value: 'all', label: '收藏'}, {value: 'marked', label: '标记'},
          {value: 'listening', label: '在听'}, {value: 'listened', label: '听过'},
          {value: 'replay', label: '重听'}, {value: 'postponed', label: '稍后'},
        ]},
        {key: 'order', label: '排序', type: 'select', default: 'updated_at', values: [
          {value: 'updated_at', label: '收藏时间'}, {value: 'userRating', label: '评分'},
          {value: 'release', label: '发售日'}, {value: 'dl_count', label: '下载量'},
        ]},
      ]},
    ],
    searchFilters: [
      {key: 'order', label: '排序', type: 'select', default: 'create_date', values: [
        {value: 'create_date', label: '最新'}, {value: 'dl_count', label: '下载量'},
        {value: 'rate_average_2dp', label: '评分'}, {value: 'review_count', label: '评论数'},
        {value: 'release', label: '发售时间'},
      ]},
      subtitleOption(),
    ],
    linkPatterns: [
      'asmr\\.one/work/(\\d+)',
      'asmr\\.one/work/((?:RJ|VJ|BJ)\\d+)',
    ],
    idPattern: '^((?:RJ|VJ|BJ)\\d{5,10}|\\d{1,10})$',
    idExample: 'RJ01722913',

    account: {
      type: 'password',
      title: 'ASMR Online 账号',
      hint: '使用 asmr.one 账号登录后可查看收藏与进度',
      fields: [
        {key: 'name', label: '用户名'},
        {key: 'password', label: '密码', secret: true},
      ],
      async login(values) {
        const name = String(values && values.name || '').trim();
        const password = String(values && values.password || '');
        if (!name || !password) throw Park.error('CONFIG', '请输入账号和密码');
        await waitTurn();
        const response = await this.http.post(API + '/api/auth/me', {json: {name, password}, timeout: 20000});
        if (response.status === 401 || response.status === 403) throw Park.error('LOGIN_REQUIRED', '账号或密码错误');
        if (response.status === 429) throw Park.error('HTTP', '请求过于频繁，请稍后重试', {status: 429, params: {status: 429}});
        if (!response.ok) throw Park.error('HTTP', '站点返回 HTTP {status}', {status: response.status, params: {status: response.status}});
        if (response.body.length > 1024 * 1024) throw Park.error('PARSE', '媒体数据无效');
        const data = response.json();
        const token = data && typeof data.token === 'string' ? data.token : '';
        const user = data && data.user && typeof data.user === 'object' ? data.user : null;
        if (!token || !user || user.loggedIn !== true) throw Park.error('PARSE', '媒体数据无效');
        const display = typeof user.name === 'string' && user.name.trim() ? user.name.trim() : name;
        this.store.set(TOKEN_KEY, token);
        this.store.set(NAME_KEY, display);
        await this.store.flush();
        return {name: display};
      },
      async logout() {
        await this.clearSession();
      },
      async status() {
        const token = this.store.get(TOKEN_KEY, '');
        const name = this.store.get(NAME_KEY, '');
        if (typeof token !== 'string' || !token) return {loggedIn: false, configured: false};
        try {
          await waitTurn();
          const response = await this.http.get(API + '/api/auth/me', {
            headers: {Authorization: 'Bearer ' + token}, timeout: 20000,
          });
          if (response.ok) {
            const data = response.json();
            if (data && data.auth === true && data.user && data.user.loggedIn === true) {
              const current = typeof data.user.name === 'string' && data.user.name.trim() ? data.user.name.trim() : name;
              if (current !== name) {
                this.store.set(NAME_KEY, current);
                await this.store.flush();
              }
              return {loggedIn: true, name: current, configured: true};
            }
          }
          if (response.status === 401 || response.status === 403) {
            await this.clearSession();
            return {loggedIn: false, configured: false};
          }
        } catch (_) {}
        return {loggedIn: false, configured: true};
      },
    },
    token() {
      const token = this.store.get(TOKEN_KEY, '');
      if (typeof token !== 'string' || !token) throw Park.error('LOGIN_REQUIRED', '请先登录');
      return token;
    },
    async clearSession() {
      this.store.set(TOKEN_KEY, '');
      this.store.set(NAME_KEY, '');
      try {
        await this.store.flush();
      } catch (_) {}
    },
    parseResponse(response) {
      if (response.status === 401) throw Park.error('LOGIN_REQUIRED', '请先登录');
      if (response.status === 403) throw Park.error('BLOCKED', '访问受限，请稍后重试', {status: 403});
      if (response.status === 429) throw Park.error('HTTP', '请求过于频繁，请稍后重试', {status: 429, params: {status: 429}});
      if (response.status === 404) throw Park.error('NOT_FOUND', '内容不存在或已被删除');
      if (!response.ok) throw Park.error('HTTP', '站点返回 HTTP {status}', {status: response.status, params: {status: response.status}});
      if (response.body.length > 8 * 1024 * 1024) throw Park.error('PARSE', '媒体数据无效');
      return response.json();
    },
    async authGet(path, params) {
      const token = this.token();
      await waitTurn();
      const response = await this.http.get(API + path, {
        params, headers: {Authorization: 'Bearer ' + token}, timeout: 20000,
      });
      if (response.status === 401) {
        await this.clearSession();
        throw Park.error('LOGIN_REQUIRED', '登录已失效，请重新登录');
      }
      return this.parseResponse(response);
    },

    workId(value) {
      const raw = String(value == null ? '' : value).trim();
      if (!/^\d{1,10}$/.test(raw) || raw === '0') throw Park.error('NOT_FOUND', '内容不存在或已被删除');
      return raw;
    },
    pageNumber(value) {
      const page = Math.floor(Number(value) || 1);
      return page > 0 ? page : 1;
    },
    cover(raw) {
      if (typeof raw !== 'string' || !raw) return '';
      let url;
      try {
        url = new URL(raw, BASE);
      } catch (_) {
        return '';
      }
      if (url.protocol !== 'https:' || url.username || url.password) return '';
      const parsed = Park.url.parse(url.href, BASE, [url.hostname]);
      return parsed ? parsed.href : '';
    },
    mediaUrl(raw) {
      if (typeof raw !== 'string' || !raw) return '';
      let url;
      try {
        url = new URL(raw, API);
      } catch (_) {
        return '';
      }
      if (url.protocol !== 'https:' || url.username || url.password) return '';
      const parsed = Park.url.parse(url.href, API, [url.hostname]);
      return parsed ? parsed.href : '';
    },
    extension(title) {
      const match = /\.([a-z0-9]{1,5})$/i.exec(String(title || '').trim());
      return match ? match[1].toLowerCase() : '';
    },
    stripExtension(title) {
      return String(title || '').trim().replace(/\.[a-z0-9]{1,5}$/i, '').toLowerCase();
    },
    async api(path, params) {
      await waitTurn();
      return this.parseResponse(await this.http.get(API + path, {params, timeout: 20000}));
    },
    async popular(page, subtitle) {
      await waitTurn();
      return this.parseResponse(await this.http.post(API + '/api/recommender/popular', {
        readOnly: true,
        timeout: 20000,
        json: {keyword: '', page, pageSize: PAGE_SIZE, subtitle, localSubtitledWorks: [], withPlaylistStatus: []},
      }));
    },
    item(work) {
      if (!work || typeof work !== 'object') throw Park.error('PARSE', '媒体数据无效');
      const id = this.workId(work.id);
      const title = typeof work.title === 'string' ? work.title.trim() : '';
      if (!title) throw Park.error('PARSE', '媒体数据无效');
      const circle = work.circle && typeof work.circle === 'object' ? work.circle : {};
      const author = typeof circle.name === 'string' ? circle.name.trim() :
        typeof work.name === 'string' ? work.name.trim() : '';
      const tags = Array.isArray(work.tags)
        ? [...new Set(work.tags.map(tag => tag && typeof tag.name === 'string' ? tag.name.trim() : '').filter(Boolean))]
        : [];
      const duration = Number(work.duration);
      const rating = Number(work.rate_average_2dp);
      const rateCount = Number(work.rate_count);
      const source = typeof work.source_id === 'string' && /^(?:RJ|VJ|BJ)\d{5,10}$/.test(work.source_id) ? work.source_id : '';
      return {
        id,
        title,
        subtitle: author,
        cover: this.cover(work.mainCoverUrl || work.thumbnailCoverUrl || work.samCoverUrl),
        coverAspect: 1,
        mediaKind: 'voice',
        ...(author ? {authors: [author]} : {}),
        ...(tags.length ? {tags} : {}),
        ...(Number.isFinite(duration) && duration > 0 ? {duration} : {}),
        ...(Number.isFinite(rating) && rating > 0 && rateCount > 0 ? {rating} : {}),
        ...(typeof work.release === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(work.release) ? {uploaded: work.release} : {}),
        ...(source ? {workCode: source} : {}),
        ...(work.has_subtitle === true ? {voiceLanguageStatus: 'chineseSubtitled'} : {}),
      };
    },
    pageResult(data, page, fallbackSize = PAGE_SIZE) {
      if (!data || !Array.isArray(data.works)) throw Park.error('PARSE', '媒体数据无效');
      const pagination = data.pagination && typeof data.pagination === 'object' ? data.pagination : {};
      const total = Number(pagination.totalCount);
      const size = Number(pagination.pageSize) > 0 ? Number(pagination.pageSize) : fallbackSize;
      const items = data.works.map(work => this.item(work));
      return {
        items,
        page,
        ...(Number.isFinite(total) && total >= 0 ? {total} : {}),
        hasNext: Number.isFinite(total) && total >= 0 ? page * size < total : items.length >= size,
      };
    },
    async favorites(request = {}) {
      const options = request.options && typeof request.options === 'object' ? request.options : {};
      const type = options.type === 'all' || options.type === 'reviews' || FAVORITE_FILTERS.has(options.type)
        ? options.type : 'all';
      const order = FAVORITE_ORDERS.has(options.order) ? options.order : 'updated_at';
      const page = this.pageNumber(request.page);
      const params = {order, sort: 'desc', page, pageSize: PAGE_SIZE};
      if (type !== 'all' && type !== 'reviews') params.filter = type;
      const data = await this.authGet('/api/review', params);
      return this.pageResult(data, page);
    },
    async feed(key, request = {}) {
      const page = this.pageNumber(request.page);
      const subtitle = request.options && request.options.subtitle === true ? 1 : 0;
      if (key === 'favorites') return this.favorites(request);
      if (key === 'recommend') return this.pageResult(await this.popular(page, subtitle), page);
      const feed = {
        new: {order: 'create_date'},
        popular: {order: 'dl_count'},
        rating: {order: 'rate_average_2dp'},
        subtitle: {order: 'release', subtitle: 1},
      }[key];
      if (!feed) throw Park.error('CONFIG', '筛选参数无效');
      const data = await this.api('/api/works', {
        order: feed.order, sort: 'desc', page, pageSize: PAGE_SIZE,
        subtitle: feed.subtitle === 1 ? 1 : subtitle,
      });
      return this.pageResult(data, page);
    },
    async search(request = {}) {
      const keyword = String(request.keyword == null ? '' : request.keyword).trim();
      if (!keyword) return {items: [], page: 1, hasNext: false};
      if (keyword.length > 300) throw Park.error('CONFIG', '筛选参数无效');
      const filters = request.filters && typeof request.filters === 'object' ? request.filters : {};
      const order = ORDERS.has(filters.order) ? filters.order : 'create_date';
      const page = this.pageNumber(request.page);
      const data = await this.api('/api/search/' + encodeURIComponent(keyword), {
        order, sort: 'desc', page, pageSize: PAGE_SIZE,
        subtitle: filters.subtitle === true ? 1 : 0,
        includeTranslationWorks: true,
      });
      return this.pageResult(data, page);
    },
    async resolveLink(value) {
      const raw = String(value == null ? '' : value).trim();
      if (/^\d{1,10}$/.test(raw) && raw !== '0') return raw;
      const code = raw.toUpperCase();
      if (!/^(?:RJ|VJ|BJ)\d{5,10}$/.test(code)) throw Park.error('NOT_FOUND', '内容不存在或已被删除');
      const data = await this.api('/api/search/' + encodeURIComponent(code), {page: 1, pageSize: PAGE_SIZE, order: 'dl_count', sort: 'desc'});
      if (!data || !Array.isArray(data.works)) throw Park.error('PARSE', '媒体数据无效');
      const hit = data.works.find(work => String(work.source_id || '').toUpperCase() === code);
      if (!hit) throw Park.error('NOT_FOUND', '内容不存在或已被删除');
      return this.workId(hit.id);
    },
    async detail(value) {
      const raw = String(value == null ? '' : value).trim();
      const id = /^\d{1,10}$/.test(raw) ? this.workId(raw) : await this.resolveLink(raw);
      const work = await this.api('/api/work/' + id);
      if (!work || String(work.id) !== id) throw Park.error('PARSE', '媒体数据无效');
      const item = this.item(work);
      const circle = work.circle && typeof work.circle === 'object' ? work.circle : {};
      const circleName = typeof circle.name === 'string' ? circle.name.trim() : '';
      const tags = [];
      const vas = Array.isArray(work.vas)
        ? work.vas.map(va => va && typeof va.name === 'string' ? va.name.trim() : '').filter(Boolean)
        : [];
      if (vas.length) {
        tags.push({namespace: 'va', label: '声优', tags: vas.map(name =>
          name.includes('$') ? {name} : {name, keyword: `$va:${name}$`})});
      }
      if (circleName) {
        tags.push({namespace: 'circle', label: '社团', tags: [circleName.includes('$')
          ? {name: circleName} : {name: circleName, keyword: `$circle:${circleName}$`}]});
      }
      const workTags = Array.isArray(work.tags)
        ? [...new Set(work.tags.map(tag => tag && typeof tag.name === 'string' ? tag.name.trim() : '').filter(Boolean))]
        : [];
      if (workTags.length) {
        tags.push({namespace: 'tag', label: '标签', tags: workTags.map(name =>
          name.includes('$') ? {name} : {name, keyword: `$tag:${name}$`})});
      }
      const variants = Array.isArray(work.other_language_editions_in_db)
        ? work.other_language_editions_in_db.map(edition => {
          if (!edition || !/^\d{1,10}$/.test(String(edition.id || ''))) return null;
          const title = typeof edition.title === 'string' ? edition.title.trim() : '';
          return title ? {id: String(edition.id), title, cover: ''} : null;
        }).filter(Boolean)
        : [];
      return {
        ...item,
        url: BASE + '/work/' + id,
        description: '',
        authors: circleName ? [circleName] : [],
        tags,
        voiceRoot: {id, name: item.title, type: 'directory'},
        ...(variants.length ? {variants} : {}),
      };
    },
    async tree(id) {
      const saved = trees.get(id);
      if (saved && Date.now() - saved.time < TREE_TTL) return saved.value;
      const data = await this.api('/api/tracks/' + id, {v: 2});
      if (!Array.isArray(data) || data.length > 20000) throw Park.error('PARSE', '媒体数据无效');
      trees.set(id, {time: Date.now(), value: data});
      return data;
    },
    nodeId(workId, node, path) {
      if (node.type === 'folder') return workId + '/d/' + path.join('.');
      const hash = typeof node.hash === 'string' ? node.hash : '';
      if (/^\d+\/\d+$/.test(hash)) return hash;
      return workId + '/f/' + path.join('.');
    },
    folderPath(workId, directory) {
      const raw = String(directory == null ? '' : directory);
      if (raw === workId) return [];
      const prefix = workId + '/d/';
      if (!raw.startsWith(prefix)) throw Park.error('NOT_FOUND', '内容不存在或已被删除');
      const rest = raw.slice(prefix.length);
      if (!/^\d+(?:\.\d+){0,16}$/.test(rest)) throw Park.error('NOT_FOUND', '内容不存在或已被删除');
      return rest.split('.').map(Number);
    },
    nodeName(node) {
      const title = node && typeof node.title === 'string' ? node.title.trim() : '';
      if (!title) throw Park.error('PARSE', '媒体数据无效');
      return title;
    },
    nodeType(node) {
      const title = this.nodeName(node);
      if (node.type === 'folder') return 'directory';
      if (node.type === 'audio') return 'audio';
      if (node.type === 'video') return 'video';
      if (node.type === 'image') return 'image';
      if (node.type === 'text') {
        const ext = this.extension(title);
        if (SUBTITLE_EXT.has(ext)) return 'subtitle';
        if (ext === 'txt' || ext === 'md') return 'script';
        return 'other';
      }
      return 'other';
    },
    async voiceDirectory(value, directory, options = {}) {
      const id = this.workId(value);
      const tree = await this.tree(id);
      const path = this.folderPath(id, directory);
      let nodes = tree;
      let node = null;
      for (const index of path) {
        if (!Array.isArray(nodes) || index >= nodes.length) throw Park.error('NOT_FOUND', '内容不存在或已被删除');
        node = nodes[index];
        if (!node || node.type !== 'folder') throw Park.error('NOT_FOUND', '内容不存在或已被删除');
        nodes = node.children;
      }
      if (!Array.isArray(nodes)) throw Park.error('PARSE', '媒体数据无效');
      const subtitleTitles = new Map();
      nodes.forEach((child, index) => {
        if (!child || this.nodeType(child) !== 'subtitle') return;
        const childPath = path.concat(index);
        const subtitleId = this.nodeId(id, child, childPath);
        const title = this.nodeName(child).toLowerCase();
        const base = this.stripExtension(title);
        for (const key of [title, base]) {
          if (!subtitleTitles.has(key)) subtitleTitles.set(key, []);
          subtitleTitles.get(key).push(subtitleId);
        }
      });
      const page = this.pageNumber(options.page);
      const start = (page - 1) * 100;
      const selected = [];
      for (let index = start; index < Math.min(start + 100, nodes.length); index += 1) {
        const child = nodes[index];
        if (!child || typeof child !== 'object') throw Park.error('PARSE', '媒体数据无效');
        const childPath = path.concat(index);
        const nodeType = this.nodeType(child);
        const name = this.nodeName(child);
        const nodeId = this.nodeId(id, child, childPath);
        if (nodeType === 'subtitle') {
          selected.push({id: nodeId, name, type: 'subtitle', subtitleLanguage: 'zh'});
        } else if (nodeType === 'audio' || nodeType === 'video') {
          const title = name.toLowerCase();
          const ids = new Set();
          for (const key of [title, this.stripExtension(title)]) {
            const matches = subtitleTitles.get(key);
            if (matches) matches.forEach(subtitleId => ids.add(subtitleId));
          }
          selected.push({id: nodeId, name, type: nodeType, ...(ids.size ? {subtitleIds: [...ids].slice(0, 50)} : {})});
        } else {
          selected.push({id: nodeId, name, type: nodeType});
        }
      }
      return {items: selected, hasNext: start + 100 < nodes.length};
    },
    findNode(tree, workId, nodeId) {
      let found = null;
      const walk = (nodes, path) => {
        if (found || !Array.isArray(nodes)) return;
        for (let index = 0; index < nodes.length && !found; index += 1) {
          const node = nodes[index];
          if (!node || typeof node !== 'object') throw Park.error('PARSE', '媒体数据无效');
          const current = path.concat(index);
          if (this.nodeId(workId, node, current) === nodeId) {
            found = node;
            return;
          }
          if (Array.isArray(node.children)) walk(node.children, current);
        }
      };
      walk(tree, []);
      if (!found) throw Park.error('NOT_FOUND', '音轨不存在');
      return found;
    },
    nodeUrl(node) {
      const stream = this.mediaUrl(node.mediaStreamUrl);
      if (stream) return stream;
      const download = this.mediaUrl(node.mediaDownloadUrl);
      if (download) return download;
      throw Park.error('UNSUPPORTED', '此作品没有可播放的音轨');
    },
    async voiceResource(value, nodeId) {
      const id = this.workId(value);
      const tree = await this.tree(id);
      const node = this.findNode(tree, id, String(nodeId == null ? '' : nodeId));
      const type = this.nodeType(node);
      if (type === 'directory') throw Park.error('NOT_FOUND', '音轨不存在');
      const format = this.extension(this.nodeName(node));
      if (!format) throw Park.error('UNSUPPORTED', '媒体格式不支持');
      return {url: this.nodeUrl(node), format};
    },
    async videos(value, episodeId) {
      const id = this.workId(value);
      const tree = await this.tree(id);
      const node = this.findNode(tree, id, String(episodeId == null ? '' : episodeId));
      const type = this.nodeType(node);
      if (type !== 'audio' && type !== 'video') throw Park.error('UNSUPPORTED', '此作品没有可播放的音轨');
      const format = this.extension(this.nodeName(node));
      if (!AUDIO_EXT.has(format) && !VIDEO_EXT.has(format)) throw Park.error('UNSUPPORTED', '媒体格式不支持');
      return [{url: this.nodeUrl(node), format, label: '原画', preferred: true}];
    },
  });
})();
