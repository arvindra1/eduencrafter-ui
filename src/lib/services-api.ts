import { config } from "./config";
import { ApiError } from "./auth-api";

export type PageMeta = { page: number; limit: number; total: number; totalPages: number };
export type ServicePaged<T> = { items: T[]; meta: PageMeta };

const qs = (params: Record<string, string | number | boolean | undefined>) => {
  const p = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== "") p.set(k, String(v));
  });
  const s = p.toString();
  return s ? `?${s}` : "";
};

/**
 * Shared HTTP helper for all 8 Go microservices.
 * Handles both `{ error: { code, message } }` (new services) and `{ error: "msg" }` (auth service).
 */
export async function svcCall<T>(baseUrl: string, path: string, init?: { method?: string; json?: unknown }): Promise<T> {
  let res: Response;
  const method = init?.method ?? (init?.json !== undefined ? "POST" : "GET");
  try {
    res = await fetch(`${baseUrl}${path}`, {
      method,
      credentials: "include",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: init?.json !== undefined ? JSON.stringify(init.json) : undefined,
    });
  } catch {
    throw new ApiError("Can't reach the service. Ensure the backend and gateway are running.");
  }
  if (res.status === 304) return {} as T;
  const raw = (await res.json().catch(() => ({}))) as { error?: string | { code?: string; message?: string }; message?: string } & T;
  if (!res.ok) {
    const msg =
      typeof raw.error === "string"
        ? raw.error
        : raw.error?.message || raw.message || `Request failed (${res.status})`;
    throw new ApiError(msg, res.status);
  }
  return raw;
}

/* ==================== 1. Public Portal Manager (:8091) ==================== */

export type ThemePalette = {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
  mutedText: string;
  border: string;
  logoAccent?: string;
};

export type SiteConfigDoc = {
  id?: string;
  orgId: string;
  surface: "website" | "portal";
  customDomain?: string;
  brandName: string;
  tagline?: string;
  logoLightUrl?: string;
  logoDarkUrl?: string;
  faviconUrl?: string;
  contactEmail?: string;
  contactPhone?: string;
  officeAddress?: string;
  socialLinks?: Record<string, string>;
  lightTheme: ThemePalette;
  darkTheme: ThemePalette;
  typography: { headingFont: string; bodyFont: string; baseSizePx: number; scaleRatio?: string };
  borderRadius?: string;
  customCssTokens?: Record<string, string>;
  defaultTheme?: string;
  announcement?: { enabled: boolean; text: string; linkText?: string; linkUrl?: string; variant?: string };
  featureFlags?: Record<string, boolean>;
  defaultSeo: { title?: string; description?: string; keywords?: string; ogImageUrl?: string; canonicalUrl?: string; noIndex?: boolean };
  footerText?: string;
  version?: number;
  updatedAt?: string;
};

export type NavLinkItem = { id: string; label: string; href: string; target?: string; order: number; visible: boolean; megaMenu?: boolean; badge?: string; children?: NavLinkItem[] };
export type NavigationDoc = { id?: string; orgId?: string; surface: "website" | "portal"; location: "header" | "footer" | "sidebar"; items: NavLinkItem[]; ctaLabel?: string; ctaHref?: string };
export type PageBlock = { id: string; type: string; order: number; visible: boolean; settings?: Record<string, unknown>; data: Record<string, unknown> };
export type CmsPage = {
  id: string;
  orgId: string;
  surface: "website" | "portal";
  slug: string;
  title: string;
  description?: string;
  blocks: PageBlock[];
  seo: { title?: string; description?: string; noIndex?: boolean };
  status: "draft" | "published" | "archived";
  version: number;
  publishedAt?: string;
  updatedAt?: string;
};
export type PageVersion = { id: string; pageId: string; version: number; title: string; note?: string; createdAt: string; createdBy?: string };
export type RedirectRule = { id?: string; orgId?: string; surface: "website" | "portal"; fromPath: string; toPath: string; statusCode: number; enabled: boolean };
export type MediaAsset = { id: string; orgId: string; name: string; category: string; url: string; mimeType?: string; altText?: string; createdAt?: string };

export const portalCmsApi = {
  getConfig: (surface: "website" | "portal", orgId?: string) => svcCall<SiteConfigDoc>(config.portalApi, `/portal/${surface}/config${qs({ orgId })}`),
  saveConfig: (surface: "website" | "portal", body: Partial<SiteConfigDoc>, orgId?: string) => svcCall<SiteConfigDoc>(config.portalApi, `/portal/${surface}/config${qs({ orgId })}`, { method: "PUT", json: body }),
  listNavs: (surface: "website" | "portal", orgId?: string) => svcCall<{ items: NavigationDoc[] }>(config.portalApi, `/portal/${surface}/navigations${qs({ orgId })}`),
  saveNav: (surface: "website" | "portal", location: "header" | "footer" | "sidebar", body: Partial<NavigationDoc>, orgId?: string) =>
    svcCall<NavigationDoc>(config.portalApi, `/portal/${surface}/navigations/${location}${qs({ orgId })}`, { method: "PUT", json: body }),
  listPages: (surface: "website" | "portal", orgId?: string) => svcCall<ServicePaged<CmsPage>>(config.portalApi, `/portal/${surface}/pages${qs({ orgId, limit: 100 })}`),
  createPage: (surface: "website" | "portal", body: Partial<CmsPage>, orgId?: string) => svcCall<CmsPage>(config.portalApi, `/portal/${surface}/pages${qs({ orgId })}`, { json: body }),
  updatePage: (surface: "website" | "portal", id: string, body: Partial<CmsPage> & { note?: string }) =>
    svcCall<CmsPage>(config.portalApi, `/portal/${surface}/pages/${id}`, { method: "PUT", json: body }),
  deletePage: (surface: "website" | "portal", id: string) => svcCall<{ deleted: boolean }>(config.portalApi, `/portal/${surface}/pages/${id}`, { method: "DELETE" }),
  publishPage: (surface: "website" | "portal", id: string) => svcCall<CmsPage>(config.portalApi, `/portal/${surface}/pages/${id}/publish`, { json: {} }),
  unpublishPage: (surface: "website" | "portal", id: string) => svcCall<CmsPage>(config.portalApi, `/portal/${surface}/pages/${id}/unpublish`, { json: {} }),
  listVersions: (surface: "website" | "portal", id: string) => svcCall<{ items: PageVersion[] }>(config.portalApi, `/portal/${surface}/pages/${id}/versions`),
  rollbackPage: (surface: "website" | "portal", id: string, version: number) => svcCall<CmsPage>(config.portalApi, `/portal/${surface}/pages/${id}/rollback/${version}`, { json: {} }),
  listRedirects: (surface: "website" | "portal", orgId?: string) => svcCall<{ items: RedirectRule[] }>(config.portalApi, `/portal/${surface}/redirects${qs({ orgId })}`),
  upsertRedirect: (surface: "website" | "portal", body: RedirectRule, orgId?: string) => svcCall<RedirectRule>(config.portalApi, `/portal/${surface}/redirects${qs({ orgId })}`, { method: "PUT", json: body }),
  deleteRedirect: (surface: "website" | "portal", id: string, orgId?: string) => svcCall<{ deleted: boolean }>(config.portalApi, `/portal/${surface}/redirects/${id}${qs({ orgId })}`, { method: "DELETE" }),
  listAssets: (orgId?: string) => svcCall<ServicePaged<MediaAsset>>(config.portalApi, `/portal/assets${qs({ orgId, limit: 100 })}`),
  createAsset: (body: Partial<MediaAsset>, orgId?: string) => svcCall<MediaAsset>(config.portalApi, `/portal/assets${qs({ orgId })}`, { json: body }),
  deleteAsset: (id: string, orgId?: string) => svcCall<{ deleted: boolean }>(config.portalApi, `/portal/assets/${id}${qs({ orgId })}`, { method: "DELETE" }),
};

/* ==================== 2 & 3. Courses (:8092 & :8093) ==================== */

export type Lesson = {
  id: string;
  title: string;
  type: "video" | "article" | "live_class" | "lab" | "assessment" | "resource";
  contentUrl?: string;
  contentText?: string;
  durationMinutes: number;
  order: number;
  isPreview: boolean;
  resourceRefId?: string;
};

export type CourseModule = { id: string; title: string; description?: string; order: number; lessons: Lesson[] };

export type CourseCategory = {
  id: string;
  orgId: string;
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  order: number;
  featured: boolean;
  courseCount?: number;
};

export type Course = {
  id: string;
  orgId: string;
  title: string;
  slug: string;
  shortDescription?: string;
  description?: string;
  categoryId?: string;
  categoryName?: string;
  level?: string;
  language?: string;
  thumbnailUrl?: string;
  promoVideoUrl?: string;
  tags?: string[];
  prerequisites?: string[];
  learningOutcomes?: string[];
  isFree: boolean;
  currency: string;
  pricePaise: number;
  discountPaise?: number;
  durationMinutes: number;
  visibility: "public" | "org_only" | "private";
  featured: boolean;
  status: "draft" | "published" | "archived";
  enrolledCount: number;
  modules: CourseModule[];
  publishedAt?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type Enrollment = {
  id: string;
  courseId: string;
  orgId: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  source: string;
  paymentRefId?: string;
  status: "active" | "suspended" | "completed";
  progressPct: number;
  enrolledAt: string;
  completedAt?: string;
};

export type LessonProgress = { id?: string; courseId: string; lessonId: string; userId: string; completed: boolean; watchedSecs: number; lastPosition: number };

export const courseFetchApi = {
  listPublic: (f: { q?: string; categoryId?: string; level?: string; pricing?: string; sort?: string; page?: number; limit?: number } = {}) =>
    svcCall<ServicePaged<Course>>(config.courseFetchApi, `/public/courses${qs(f)}`),
  featured: () => svcCall<{ items: Course[] }>(config.courseFetchApi, `/public/courses/featured`),
  categories: () => svcCall<{ items: CourseCategory[] }>(config.courseFetchApi, `/public/courses/categories`),
  megaMenu: () => svcCall<{ groups: { category: CourseCategory; courses: Course[] }[] }>(config.courseFetchApi, `/public/courses/mega-menu`),
  detail: (idOrSlug: string) => svcCall<Course>(config.courseFetchApi, `/public/courses/${idOrSlug}`),
  myCourses: () => svcCall<{ items: { enrollment: Enrollment; course: Course }[] }>(config.courseFetchApi, `/courses/my`),
  bookmarks: () => svcCall<{ items: Course[] }>(config.courseFetchApi, `/courses/bookmarks`),
  toggleBookmark: (id: string) => svcCall<{ bookmarked: boolean }>(config.courseFetchApi, `/courses/${id}/bookmark`, { json: {} }),
  learn: (id: string) => svcCall<{ course: Course; enrollment: Enrollment | null; progress: LessonProgress[] }>(config.courseFetchApi, `/courses/${id}/learn`),
  saveProgress: (courseId: string, lessonId: string, body: { completed: boolean; watchedSecs: number; lastPosition: number }) =>
    svcCall<{ progress: LessonProgress; courseProgressPct: number }>(config.courseFetchApi, `/courses/${courseId}/lessons/${lessonId}/progress`, { json: body }),
};

export const courseManageApi = {
  listCategories: () => svcCall<{ items: CourseCategory[] }>(config.courseManageApi, `/courses/manage/categories`),
  createCategory: (body: Partial<CourseCategory>) => svcCall<CourseCategory>(config.courseManageApi, `/courses/manage/categories`, { json: body }),
  updateCategory: (id: string, body: Partial<CourseCategory>) => svcCall<CourseCategory>(config.courseManageApi, `/courses/manage/categories/${id}`, { method: "PUT", json: body }),
  deleteCategory: (id: string) => svcCall<{ deleted: boolean }>(config.courseManageApi, `/courses/manage/categories/${id}`, { method: "DELETE" }),
  listCourses: (f: { status?: string; q?: string; page?: number; limit?: number } = {}) => svcCall<ServicePaged<Course>>(config.courseManageApi, `/courses/manage${qs(f)}`),
  getCourse: (id: string) => svcCall<Course>(config.courseManageApi, `/courses/manage/${id}`),
  createCourse: (body: Partial<Course>) => svcCall<Course>(config.courseManageApi, `/courses/manage`, { json: body }),
  updateCourse: (id: string, body: Partial<Course>) => svcCall<Course>(config.courseManageApi, `/courses/manage/${id}`, { method: "PUT", json: body }),
  deleteCourse: (id: string) => svcCall<{ deleted: boolean }>(config.courseManageApi, `/courses/manage/${id}`, { method: "DELETE" }),
  publishCourse: (id: string) => svcCall<Course>(config.courseManageApi, `/courses/manage/${id}/publish`, { json: {} }),
  unpublishCourse: (id: string) => svcCall<Course>(config.courseManageApi, `/courses/manage/${id}/unpublish`, { json: {} }),
  archiveCourse: (id: string) => svcCall<Course>(config.courseManageApi, `/courses/manage/${id}/archive`, { json: {} }),
  duplicateCourse: (id: string) => svcCall<Course>(config.courseManageApi, `/courses/manage/${id}/duplicate`, { json: {} }),
  addModule: (courseId: string, body: { title: string; description?: string; order?: number }) =>
    svcCall<CourseModule>(config.courseManageApi, `/courses/manage/${courseId}/modules`, { json: body }),
  updateModule: (courseId: string, modId: string, body: { title?: string; description?: string; order?: number }) =>
    svcCall<CourseModule>(config.courseManageApi, `/courses/manage/${courseId}/modules/${modId}`, { method: "PUT", json: body }),
  deleteModule: (courseId: string, modId: string) =>
    svcCall<{ deleted: boolean }>(config.courseManageApi, `/courses/manage/${courseId}/modules/${modId}`, { method: "DELETE" }),
  addLesson: (courseId: string, modId: string, body: Partial<Lesson>) =>
    svcCall<Lesson>(config.courseManageApi, `/courses/manage/${courseId}/modules/${modId}/lessons`, { json: body }),
  updateLesson: (courseId: string, modId: string, lessonId: string, body: Partial<Lesson>) =>
    svcCall<Lesson>(config.courseManageApi, `/courses/manage/${courseId}/modules/${modId}/lessons/${lessonId}`, { method: "PUT", json: body }),
  deleteLesson: (courseId: string, modId: string, lessonId: string) =>
    svcCall<{ deleted: boolean }>(config.courseManageApi, `/courses/manage/${courseId}/modules/${modId}/lessons/${lessonId}`, { method: "DELETE" }),
  listEnrollments: (courseId: string, page = 1, limit = 50) =>
    svcCall<ServicePaged<Enrollment>>(config.courseManageApi, `/courses/manage/${courseId}/enrollments${qs({ page, limit })}`),
  manualEnroll: (courseId: string, body: { userId: string; userName?: string; userEmail?: string; source?: string }) =>
    svcCall<Enrollment>(config.courseManageApi, `/courses/manage/${courseId}/enrollments`, { json: body }),
  updateEnrollmentStatus: (courseId: string, userId: string, status: Enrollment["status"]) =>
    svcCall<{ status: string }>(config.courseManageApi, `/courses/manage/${courseId}/enrollments/${userId}`, { method: "PATCH", json: { status } }),
};

/* ==================== 4. Payment Service (:8094) ==================== */

export type Order = {
  id: string;
  orgId: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  courseId: string;
  courseTitle: string;
  currency: string;
  baseAmountPaise: number;
  discountPaise: number;
  amountPaise: number;
  couponCode?: string;
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  receipt: string;
  invoiceNumber?: string;
  status: "created" | "paid" | "failed" | "refunded" | "cancelled";
  mock?: boolean;
  enrolled: boolean;
  refundId?: string;
  refundAmountPaise?: number;
  failureReason?: string;
  paidAt?: string;
  refundedAt?: string;
  createdAt: string;
};

export type Coupon = {
  id: string;
  orgId?: string;
  code: string;
  description?: string;
  discountType: "percent" | "flat";
  value: number;
  maxDiscountPaise?: number;
  minOrderPaise?: number;
  courseIds?: string[];
  usageLimit?: number;
  usedCount: number;
  expiresAt?: string;
  active: boolean;
  createdAt?: string;
};

export type Invoice = {
  invoiceNumber: string;
  orderId: string;
  razorpayOrderId: string;
  paymentId?: string;
  status: string;
  courseId: string;
  courseTitle: string;
  buyerId: string;
  buyerName?: string;
  buyerEmail?: string;
  currency: string;
  baseAmountPaise: number;
  discountPaise: number;
  totalPaise: number;
  couponCode?: string;
  issuedAt?: string;
};

export const paymentApi = {
  previewCoupon: (courseId: string, couponCode: string) =>
    svcCall<{ code: string; baseAmountPaise: number; discountPaise: number; finalAmountPaise: number; currency: string }>(config.paymentApi, `/payments/coupons/preview`, { json: { courseId, couponCode } }),
  createOrder: (courseId: string, couponCode?: string) =>
    svcCall<{ order: Order; requiresCheckout: boolean; razorpay?: { keyId: string; orderId: string; amount: number; currency: string; mock?: boolean } }>(config.paymentApi, `/payments/orders`, { json: { courseId, couponCode } }),
  verifyPayment: (body: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) =>
    svcCall<{ verified: boolean; order: Order }>(config.paymentApi, `/payments/verify`, { json: body }),
  myOrders: (f: { status?: string; page?: number; limit?: number } = {}) => svcCall<ServicePaged<Order>>(config.paymentApi, `/payments/my${qs(f)}`),
  listOrders: (f: { status?: string; userId?: string; orgId?: string; page?: number; limit?: number } = {}) => svcCall<ServicePaged<Order>>(config.paymentApi, `/payments/orders${qs(f)}`),
  getInvoice: (orderId: string) => svcCall<Invoice>(config.paymentApi, `/payments/orders/${orderId}/invoice`),
  refundOrder: (orderId: string, body: { amountPaise?: number; reason?: string }) => svcCall<{ refund: { id: string; amount: number; status: string }; order: Order }>(config.paymentApi, `/payments/orders/${orderId}/refund`, { json: body }),
  listCoupons: () => svcCall<{ items: Coupon[] }>(config.paymentApi, `/payments/coupons`),
  createCoupon: (body: Partial<Coupon>) => svcCall<Coupon>(config.paymentApi, `/payments/coupons`, { json: body }),
  deleteCoupon: (id: string) => svcCall<{ deleted: boolean }>(config.paymentApi, `/payments/coupons/${id}`, { method: "DELETE" }),
};

/* ==================== 5 & 6. Exams (:8095 & :8096) ==================== */

export type QuestionOption = { id?: string; text: string; isCorrect?: boolean };
export type Question = {
  id: string;
  orgId: string;
  type: "mcq_single" | "mcq_multi" | "true_false" | "short_answer" | "long_answer" | "coding";
  prompt: string;
  subject?: string;
  topic?: string;
  difficulty?: "easy" | "medium" | "hard";
  tags?: string[];
  options?: QuestionOption[];
  correctAnswer?: string;
  explanation?: string;
  marks: number;
  negativeMarks?: number;
};

export type ExamSection = { id: string; title: string; description?: string; order: number; questions: { questionId: string; marksOverride?: number; negativeOverride?: number; order: number }[] };
export type Exam = {
  id: string;
  orgId: string;
  courseId?: string;
  title: string;
  description?: string;
  instructions?: string;
  durationMinutes: number;
  totalMarks: number;
  passingMarks: number;
  maxAttempts: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  showResultPolicy: "immediate" | "after_end" | "manual";
  startAt?: string;
  endAt?: string;
  proctoring: { maxTabSwitches: number; autoSubmitOnLimit: boolean; requireFullscreen: boolean; webcamRequired: boolean; blockCopyPaste: boolean };
  sections: ExamSection[];
  status: "draft" | "published" | "archived";
  version: number;
};

export type AttemptQuestion = { id: string; sectionId?: string; type: Question["type"]; prompt: string; options?: { id: string; text: string }[]; marks: number; negativeMarks?: number };
export type AttemptAnswer = { questionId: string; selectedOptions?: string[]; textAnswer?: string; awardedMarks?: number; isCorrect?: boolean; feedback?: string; graded?: boolean };
export type ExamAttempt = {
  id: string;
  examId: string;
  examTitle: string;
  orgId: string;
  userId: string;
  userName?: string;
  attemptNumber: number;
  status: string;
  durationMinutes: number;
  totalMarks: number;
  passingMarks: number;
  maxTabSwitches: number;
  answers: Record<string, AttemptAnswer>;
  events: { type: string; detail?: string; timestamp: string }[];
  tabSwitchCount: number;
  flagged: boolean;
  score: number;
  passed: boolean;
  startedAt: string;
  expiresAt: string;
  submittedAt?: string;
  gradedAt?: string;
};

export type ExamAnalytics = {
  examId: string;
  totalAttempts: number;
  gradedCount: number;
  passedCount: number;
  flaggedCount: number;
  averageScore: number;
  highestScore: number;
  lowestScore: number;
  passRatePct: number;
};

export const examManageApi = {
  listQuestions: (f: { subject?: string; difficulty?: string; type?: string; page?: number; limit?: number } = {}) =>
    svcCall<ServicePaged<Question>>(config.examManageApi, `/exams/manage/questions${qs(f)}`),
  createQuestion: (body: Partial<Question>) => svcCall<Question>(config.examManageApi, `/exams/manage/questions`, { json: body }),
  updateQuestion: (id: string, body: Partial<Question>) => svcCall<Question>(config.examManageApi, `/exams/manage/questions/${id}`, { method: "PUT", json: body }),
  deleteQuestion: (id: string) => svcCall<{ deleted: boolean }>(config.examManageApi, `/exams/manage/questions/${id}`, { method: "DELETE" }),
  listExams: (f: { courseId?: string; status?: string; page?: number; limit?: number } = {}) =>
    svcCall<ServicePaged<Exam>>(config.examManageApi, `/exams/manage${qs(f)}`),
  createExam: (body: Partial<Exam>) => svcCall<Exam>(config.examManageApi, `/exams/manage`, { json: body }),
  updateExam: (id: string, body: Partial<Exam>) => svcCall<Exam>(config.examManageApi, `/exams/manage/${id}`, { method: "PUT", json: body }),
  deleteExam: (id: string) => svcCall<{ deleted: boolean }>(config.examManageApi, `/exams/manage/${id}`, { method: "DELETE" }),
  addSection: (examId: string, body: { title: string; description?: string }) =>
    svcCall<ExamSection>(config.examManageApi, `/exams/manage/${examId}/sections`, { json: body }),
  attachQuestion: (examId: string, sectionId: string, body: { questionId: string; marksOverride?: number }) =>
    svcCall<Exam>(config.examManageApi, `/exams/manage/${examId}/sections/${sectionId}/questions`, { json: body }),
  publishExam: (id: string) => svcCall<Exam>(config.examManageApi, `/exams/manage/${id}/publish`, { json: {} }),
  archiveExam: (id: string) => svcCall<Exam>(config.examManageApi, `/exams/manage/${id}/archive`, { json: {} }),
};

export const examConductApi = {
  start: (examId: string) => svcCall<{ attempt: ExamAttempt; questions: AttemptQuestion[]; remainingSeconds: number }>(config.examConductApi, `/exams/conduct/${examId}/start`, { json: {} }),
  myAttempts: (page = 1, limit = 50) => svcCall<ServicePaged<ExamAttempt>>(config.examConductApi, `/exams/conduct/my-attempts${qs({ page, limit })}`),
  getAttempt: (attemptId: string) => svcCall<{ attempt: ExamAttempt; questions: AttemptQuestion[]; remainingSeconds: number }>(config.examConductApi, `/exams/conduct/attempts/${attemptId}`),
  saveAnswers: (attemptId: string, answers: { questionId: string; selectedOptions?: string[]; textAnswer?: string }[]) =>
    svcCall<{ saved: number; remainingSeconds: number }>(config.examConductApi, `/exams/conduct/attempts/${attemptId}/answers`, { method: "PUT", json: { answers } }),
  logEvent: (attemptId: string, type: string, detail?: string) =>
    svcCall<{ tabSwitchCount: number; flagged: boolean; status: string }>(config.examConductApi, `/exams/conduct/attempts/${attemptId}/events`, { json: { type, detail } }),
  submit: (attemptId: string) => svcCall<ExamAttempt>(config.examConductApi, `/exams/conduct/attempts/${attemptId}/submit`, { json: {} }),
  result: (attemptId: string) => svcCall<ExamAttempt & { resultHidden?: boolean; message?: string }>(config.examConductApi, `/exams/conduct/attempts/${attemptId}/result`),
  examAttempts: (examId: string, status?: string) => svcCall<ServicePaged<ExamAttempt>>(config.examConductApi, `/exams/conduct/exams/${examId}/attempts${qs({ status, limit: 100 })}`),
  analytics: (examId: string) => svcCall<ExamAnalytics>(config.examConductApi, `/exams/conduct/exams/${examId}/analytics`),
  manualGrade: (attemptId: string, grades: { questionId: string; awardedMarks: number; feedback?: string }[]) =>
    svcCall<ExamAttempt>(config.examConductApi, `/exams/conduct/attempts/${attemptId}/grade`, { json: { grades } }),
  proctorAction: (attemptId: string, body: { action: "extend" | "force_submit" | "disqualify" | "warn"; extendMinutes?: number; reason?: string }) =>
    svcCall<ExamAttempt>(config.examConductApi, `/exams/conduct/attempts/${attemptId}/proctor-action`, { json: body }),
};

/* ==================== 7. Assessment Service (:8097) ==================== */

export type RubricCriterion = { id?: string; title: string; description?: string; maxPoints: number };
export type Assessment = {
  id: string;
  orgId: string;
  courseId?: string;
  moduleId?: string;
  lessonId?: string;
  title: string;
  description?: string;
  instructions?: string;
  type: "assignment" | "quiz" | "project" | "case_study" | "lab" | "peer_review";
  submissionFormats?: string[];
  rubric?: RubricCriterion[];
  maxScore: number;
  passingScore: number;
  dueDate?: string;
  latePolicy: "reject" | "accept" | "penalty";
  latePenaltyPercent?: number;
  allowResubmit: boolean;
  status: "draft" | "published" | "archived";
  createdAt?: string;
};

export type Submission = {
  id: string;
  assessmentId: string;
  orgId: string;
  userId: string;
  userName?: string;
  attemptNo: number;
  textContent?: string;
  fileUrls?: string[];
  repoUrl?: string;
  codeSnippet?: string;
  status: "draft" | "submitted" | "under_review" | "graded" | "returned";
  isLate: boolean;
  rubricScores?: { criterionId: string; points: number; comment?: string }[];
  rawScore: number;
  penaltyAmount: number;
  finalScore: number;
  passed: boolean;
  feedback?: string;
  submittedAt?: string;
  gradedAt?: string;
};

export const assessmentApi = {
  list: (f: { courseId?: string; status?: string; type?: string; page?: number; limit?: number } = {}) =>
    svcCall<ServicePaged<Assessment>>(config.assessmentApi, `/assessments${qs(f)}`),
  get: (id: string) => svcCall<Assessment>(config.assessmentApi, `/assessments/${id}`),
  create: (body: Partial<Assessment>) => svcCall<Assessment>(config.assessmentApi, `/assessments`, { json: body }),
  update: (id: string, body: Partial<Assessment>) => svcCall<Assessment>(config.assessmentApi, `/assessments/${id}`, { method: "PUT", json: body }),
  delete: (id: string) => svcCall<{ deleted: boolean }>(config.assessmentApi, `/assessments/${id}`, { method: "DELETE" }),
  publish: (id: string) => svcCall<Assessment>(config.assessmentApi, `/assessments/${id}/publish`, { json: {} }),
  archive: (id: string) => svcCall<Assessment>(config.assessmentApi, `/assessments/${id}/archive`, { json: {} }),
  submit: (id: string, body: { textContent?: string; fileUrls?: string[]; repoUrl?: string; codeSnippet?: string; draft?: boolean }) =>
    svcCall<Submission>(config.assessmentApi, `/assessments/${id}/submissions`, { json: body }),
  listSubmissions: (id: string, status?: string) => svcCall<ServicePaged<Submission>>(config.assessmentApi, `/assessments/${id}/submissions${qs({ status, limit: 100 })}`),
  mySubmissions: (id: string) => svcCall<ServicePaged<Submission>>(config.assessmentApi, `/assessments/${id}/submissions/my`),
  updateSubmission: (assessmentId: string, subId: string, body: { textContent?: string; fileUrls?: string[]; repoUrl?: string; codeSnippet?: string; submit?: boolean }) =>
    svcCall<Submission>(config.assessmentApi, `/assessments/${assessmentId}/submissions/${subId}`, { method: "PUT", json: body }),
  deleteSubmission: (assessmentId: string, subId: string) =>
    svcCall<{ deleted: boolean }>(config.assessmentApi, `/assessments/${assessmentId}/submissions/${subId}`, { method: "DELETE" }),
  gradeSubmission: (assessmentId: string, subId: string, body: { rubricScores?: { criterionId: string; points: number; comment?: string }[]; rawScore?: number; feedback?: string }) =>
    svcCall<Submission>(config.assessmentApi, `/assessments/${assessmentId}/submissions/${subId}/grade`, { json: body }),
  returnSubmission: (assessmentId: string, subId: string, feedback: string) =>
    svcCall<Submission>(config.assessmentApi, `/assessments/${assessmentId}/submissions/${subId}/return`, { json: { feedback } }),
};

/* ==================== 8. Realtime Comm Service (:8098) ==================== */

export type RoomMember = { userId: string; name?: string; role: "host" | "moderator" | "participant"; joinedAt?: string; lastReadAt?: string };
export type ChatRoom = {
  id: string;
  orgId: string;
  courseId?: string;
  type: "direct" | "course" | "batch" | "live_class" | "support";
  name: string;
  description?: string;
  members: RoomMember[];
  lastMessageAt?: string;
  createdBy: string;
};

export type ChatMessage = {
  id: string;
  roomId: string;
  senderId: string;
  senderName?: string;
  body: string;
  replyToId?: string;
  reactions?: Record<string, string[]>;
  edited?: boolean;
  deleted?: boolean;
  createdAt: string;
};

export type VideoSession = {
  id: string;
  orgId: string;
  roomId: string;
  courseId?: string;
  title: string;
  hostId: string;
  hostName?: string;
  status: "scheduled" | "live" | "ended";
  scheduledAt?: string;
  startedAt?: string;
  endedAt?: string;
  maxParticipants?: number;
  attendance?: { userId: string; userName?: string; joinedAt: string; leftAt?: string }[];
};

export const commApi = {
  listRooms: (type?: string) => svcCall<{ items: ChatRoom[] }>(config.commApi, `/comm/rooms${qs({ type })}`),
  createRoom: (body: { name: string; description?: string; type?: ChatRoom["type"]; courseId?: string; members?: { userId: string; name?: string; role?: RoomMember["role"] }[] }) =>
    svcCall<ChatRoom>(config.commApi, `/comm/rooms`, { json: body }),
  addMember: (roomId: string, body: { userId: string; name?: string; role?: RoomMember["role"] }) =>
    svcCall<ChatRoom>(config.commApi, `/comm/rooms/${roomId}/members`, { json: body }),
  removeMember: (roomId: string, userId: string) => svcCall<ChatRoom>(config.commApi, `/comm/rooms/${roomId}/members/${userId}`, { method: "DELETE" }),
  markRead: (roomId: string) => svcCall<{ read: boolean }>(config.commApi, `/comm/rooms/${roomId}/read`, { json: {} }),
  listMessages: (roomId: string, limit = 50, before?: string) => svcCall<{ items: ChatMessage[] }>(config.commApi, `/comm/rooms/${roomId}/messages${qs({ limit, before })}`),
  sendMessage: (roomId: string, body: { body: string; replyToId?: string }) => svcCall<ChatMessage>(config.commApi, `/comm/rooms/${roomId}/messages`, { json: body }),
  editMessage: (roomId: string, msgId: string, body: string) => svcCall<ChatMessage>(config.commApi, `/comm/rooms/${roomId}/messages/${msgId}`, { method: "PUT", json: { body } }),
  deleteMessage: (roomId: string, msgId: string) => svcCall<{ deleted: boolean }>(config.commApi, `/comm/rooms/${roomId}/messages/${msgId}`, { method: "DELETE" }),
  reactMessage: (roomId: string, msgId: string, emoji: string) => svcCall<ChatMessage>(config.commApi, `/comm/rooms/${roomId}/messages/${msgId}/reactions`, { json: { emoji } }),
  presence: () => svcCall<{ onlineUsers: string[] }>(config.commApi, `/comm/presence`),
  iceServers: () => svcCall<{ iceServers: RTCIceServer[] }>(config.commApi, `/comm/video/ice-servers`),
  listSessions: (f: { courseId?: string; status?: string } = {}) => svcCall<{ items: VideoSession[] }>(config.commApi, `/comm/video/sessions${qs(f)}`),
  createSession: (body: { title: string; courseId?: string; roomId?: string; scheduledAt?: string; maxParticipants?: number }) =>
    svcCall<VideoSession>(config.commApi, `/comm/video/sessions`, { json: body }),
  startSession: (id: string) => svcCall<VideoSession>(config.commApi, `/comm/video/sessions/${id}/start`, { json: {} }),
  endSession: (id: string) => svcCall<VideoSession>(config.commApi, `/comm/video/sessions/${id}/end`, { json: {} }),
  attendance: (id: string) => svcCall<{ sessionId: string; attendance: VideoSession["attendance"] }>(config.commApi, `/comm/video/sessions/${id}/attendance`),
};
