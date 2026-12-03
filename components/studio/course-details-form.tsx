'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Image from 'next/image';
import { ExternalLink, Loader2, Plus, Save, Trash2, Undo2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { DefaultEmptyBox } from '@/components/default-empty-box';
import { AudienceSelect } from '@/components/studio/audience-select';
import { TagsInput } from '@/components/studio/tags-input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { STUDIO_IMAGE_TYPES, useStudioAssetUpload } from '@/hooks/studio/use-studio-asset-upload';
import { useTenantParam } from '@/hooks/use-tenant-param';
import {
  useGetStudioCourseSettingsQuery,
  useGetStudioCoursesQuery,
  useUpdateStudioCourseSettingsMutation,
} from '@/services/studio';
import { getYouTubeVideoId, isYouTubeVideoUrl } from '@/utils/course-creation';
import { resolveLmsAssetUrl } from '@/utils/helpers';
import { fromDateTimeInputValue, toDateTimeInputValue } from '@/utils/studio';

const DATE_FIELDS = ['start_date', 'end_date', 'enrollment_start', 'enrollment_end'] as const;
const LIST_FIELDS = [
  'tags',
  'topics',
  'promotion',
  'learning_info',
  'agent_content_mode_audience',
  'course_content_mode_audience',
] as const;
const TEXT_FIELDS = [
  'language',
  'subject',
  'level',
  'title',
  'subtitle',
  'duration',
  'description',
  'short_description',
  'overview',
  'intro_video',
  'effort',
  'course_image_asset_path',
  'banner_image_asset_path',
  'video_thumbnail_image_asset_path',
  'mentor_uuid',
] as const;
const BOOLEAN_FIELDS = [
  'mentor_hidden',
  'agent_content_mode',
  'course_content_mode',
  'agent_autoplay',
  'enable_agent_based_completion',
] as const;
const IMAGE_FIELDS = {
  course_image_asset_path: 'course_image_name',
  banner_image_asset_path: 'banner_image_name',
  video_thumbnail_image_asset_path: 'video_thumbnail_image_name',
} as const;

type DateField = (typeof DATE_FIELDS)[number];
type ListField = (typeof LIST_FIELDS)[number];
type TextField = (typeof TEXT_FIELDS)[number];
type BooleanField = (typeof BOOLEAN_FIELDS)[number];
type ImageField = keyof typeof IMAGE_FIELDS;

export interface Instructor {
  name: string;
  title: string;
  organization: string;
  bio: string;
  image: string;
}

export type CourseDetailsValues = Record<TextField | DateField, string> &
  Record<ListField, string[]> &
  Record<BooleanField, boolean> & {
    instructors: Instructor[];
    pre_requisite_course: string;
    self_paced: boolean;
  };

const LANGUAGES: { value: string; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Spanish' },
  { value: 'fr', label: 'French' },
  { value: 'de', label: 'German' },
  { value: 'pt', label: 'Portuguese' },
  { value: 'it', label: 'Italian' },
  { value: 'nl', label: 'Dutch' },
  { value: 'pl', label: 'Polish' },
  { value: 'ru', label: 'Russian' },
  { value: 'uk', label: 'Ukrainian' },
  { value: 'tr', label: 'Turkish' },
  { value: 'el', label: 'Greek' },
  { value: 'sv', label: 'Swedish' },
  { value: 'da', label: 'Danish' },
  { value: 'fi', label: 'Finnish' },
  { value: 'nb', label: 'Norwegian' },
  { value: 'cs', label: 'Czech' },
  { value: 'hu', label: 'Hungarian' },
  { value: 'ro', label: 'Romanian' },
  { value: 'ar', label: 'Arabic' },
  { value: 'he', label: 'Hebrew' },
  { value: 'fa', label: 'Persian' },
  { value: 'hi', label: 'Hindi' },
  { value: 'bn', label: 'Bengali' },
  { value: 'ur', label: 'Urdu' },
  { value: 'ta', label: 'Tamil' },
  { value: 'th', label: 'Thai' },
  { value: 'vi', label: 'Vietnamese' },
  { value: 'id', label: 'Indonesian' },
  { value: 'ms', label: 'Malay' },
  { value: 'tl', label: 'Filipino' },
  { value: 'zh', label: 'Chinese' },
  { value: 'ja', label: 'Japanese' },
  { value: 'ko', label: 'Korean' },
  { value: 'sw', label: 'Swahili' },
  { value: 'am', label: 'Amharic' },
  { value: 'ha', label: 'Hausa' },
  { value: 'yo', label: 'Yoruba' },
  { value: 'ig', label: 'Igbo' },
  { value: 'zu', label: 'Zulu' },
  { value: 'af', label: 'Afrikaans' },
];

const AGENT_FLAGS: {
  field: BooleanField;
  label: string;
  hint: string;
  audience?: 'agent_content_mode_audience' | 'course_content_mode_audience';
  audienceLabel?: string;
}[] = [
  {
    field: 'mentor_hidden',
    label: 'Hide agent',
    hint: 'Hide the agent from learners in this course.',
  },
  {
    field: 'agent_content_mode',
    label: 'Enable agent content mode',
    hint: 'Learners work through units with the agent.',
    audience: 'agent_content_mode_audience',
    audienceLabel: 'Agent Content Mode Target Users',
  },
  {
    field: 'course_content_mode',
    label: 'Enable course content mode',
    hint: 'Learners work through the course content itself.',
    audience: 'course_content_mode_audience',
    audienceLabel: 'Course Content Mode Target Users',
  },
  {
    field: 'agent_autoplay',
    label: 'Enable agent autoplay',
    hint: 'Agent responses are spoken aloud automatically; students can toggle off per session.',
  },
  {
    field: 'enable_agent_based_completion',
    label: 'Enable agent based completion',
    hint: 'Disable the 5s unit auto-completion timer in favor of agent-evaluated completion.',
  },
];

// Radix Select rejects an empty-string item value.
const NONE = '__none__';
const EMPTY_INSTRUCTOR: Instructor = { name: '', title: '', organization: '', bio: '', image: '' };

const asString = (value: unknown) => (typeof value === 'string' ? value : '');
const asList = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((entry): entry is string => typeof entry === 'string')
    : typeof value === 'string' && value
      ? [value]
      : [];

export const toValues = (formData: Record<string, any>): CourseDetailsValues => {
  const values = {
    self_paced: formData.self_paced === true,
    pre_requisite_course: asList(formData.pre_requisite_courses)[0] ?? '',
    instructors: (Array.isArray(formData.instructor_info?.instructors)
      ? formData.instructor_info.instructors
      : []
    ).map((instructor: Record<string, unknown>) => ({
      name: asString(instructor?.name),
      title: asString(instructor?.title),
      organization: asString(instructor?.organization),
      bio: asString(instructor?.bio),
      image: asString(instructor?.image),
    })),
  } as CourseDetailsValues;
  TEXT_FIELDS.forEach((field) => {
    values[field] = asString(formData[field]);
  });
  DATE_FIELDS.forEach((field) => {
    values[field] = toDateTimeInputValue(formData[field]);
  });
  LIST_FIELDS.forEach((field) => {
    values[field] = asList(formData[field]);
  });
  BOOLEAN_FIELDS.forEach((field) => {
    values[field] = formData[field] === true;
  });
  return values;
};

/** `/asset-v1:…+type@asset+block@Course_Image.png` → `Course_Image.png`. */
export const imageNameFromPath = (path: string) => {
  const trimmed = path.trim();
  const marker = trimmed.lastIndexOf('block@');
  const name = marker >= 0 ? trimmed.slice(marker + 'block@'.length) : trimmed.split('/').pop();
  try {
    return decodeURIComponent(name ?? '');
  } catch {
    return name ?? '';
  }
};

/**
 * The edited fields laid over the settings they were loaded from. Fields the
 * form does not show ride along untouched, and one the author left empty keeps
 * its original `null` rather than becoming `''`.
 */
export const buildSettingsPayload = (
  formData: Record<string, any>,
  values: CourseDetailsValues,
) => {
  const payload: Record<string, any> = { ...formData, self_paced: values.self_paced };
  TEXT_FIELDS.forEach((field) => {
    const value = values[field].trim();
    payload[field] = value === '' && formData[field] == null ? formData[field] : value;
  });
  DATE_FIELDS.forEach((field) => {
    payload[field] = fromDateTimeInputValue(values[field], formData[field]);
  });
  LIST_FIELDS.forEach((field) => {
    const list = values[field].map((entry) => entry.trim()).filter(Boolean);
    payload[field] = list.length === 0 && formData[field] == null ? formData[field] : list;
  });
  // An unset flag stays unset unless the author actually flips it.
  BOOLEAN_FIELDS.forEach((field) => {
    if (values[field] !== (formData[field] === true)) payload[field] = values[field];
  });
  payload.pre_requisite_courses = values.pre_requisite_course ? [values.pre_requisite_course] : [];
  payload.instructor_info = {
    ...(formData.instructor_info ?? {}),
    instructors: values.instructors
      .map((instructor) => ({
        name: instructor.name.trim(),
        title: instructor.title.trim(),
        organization: instructor.organization.trim(),
        bio: instructor.bio.trim(),
        image: instructor.image.trim(),
      }))
      .filter((instructor) => Object.values(instructor).some(Boolean)),
  };
  // edX derives the asset path from the stored file name, so a changed path
  // has to carry its name along.
  (Object.keys(IMAGE_FIELDS) as ImageField[]).forEach((field) => {
    if (payload[field] !== formData[field]) {
      payload[IMAGE_FIELDS[field]] = payload[field] ? imageNameFromPath(payload[field]) : '';
    }
  });
  if (isYouTubeVideoUrl(values.intro_video)) {
    payload.intro_video = getYouTubeVideoId(values.intro_video);
  }
  return payload;
};

const Section = ({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description: string;
  children: ReactNode;
}) => (
  <section
    className="rounded-lg border border-gray-200 bg-white"
    data-testid={`course-details-${id}`}
  >
    <div className="border-b border-gray-200 px-5 py-4">
      <h2 className="text-sm font-semibold text-gray-900">{title}</h2>
      <p className="mt-0.5 text-sm text-gray-500">{description}</p>
    </div>
    <div className="grid gap-5 p-5 md:grid-cols-2">{children}</div>
  </section>
);

const Field = ({
  id,
  label,
  hint,
  wide,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  wide?: boolean;
  children: ReactNode;
}) => (
  <div className={wide ? 'space-y-2 md:col-span-2' : 'space-y-2'}>
    <Label htmlFor={id}>{label}</Label>
    {children}
    {hint && <p className="text-xs text-gray-500">{hint}</p>}
  </div>
);

const ReadOnly = ({ label, value }: { label: string; value: string }) => (
  <div className="space-y-1">
    <p className="text-sm font-medium text-gray-700">{label}</p>
    <p className="rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-600">
      {value || '—'}
    </p>
  </div>
);

const ImagePreview = ({ src, alt }: { src: string; alt: string }) => {
  const [failed, setFailed] = useState(false);
  const [lastSrc, setLastSrc] = useState(src);
  if (src !== lastSrc) {
    setLastSrc(src);
    setFailed(false);
  }
  if (!src || failed) return null;
  return (
    <div className="relative mt-2 aspect-video w-full max-w-xs overflow-hidden rounded-md border border-gray-200 bg-gray-100">
      <Image
        src={src}
        alt={alt}
        fill
        unoptimized
        className="object-cover"
        onError={() => setFailed(true)}
      />
    </div>
  );
};

/**
 * Course details: everything on Studio's Schedule & Details page, read from
 * and saved to Studio's course settings.
 */
export function CourseDetailsForm({ courseId }: { courseId: string }) {
  const tenant = useTenantParam();
  const { data, isLoading, isError } = useGetStudioCourseSettingsQuery({ courseKey: courseId });
  const { data: studioCourses } = useGetStudioCoursesQuery();
  const [updateSettings, { isLoading: saving }] = useUpdateStudioCourseSettingsMutation();
  const formData = data?.formData;
  const initialValues = useMemo(() => (formData ? toValues(formData) : null), [formData]);
  const [values, setValues] = useState<CourseDetailsValues | null>(null);
  const uploadAsset = useStudioAssetUpload(courseId);
  const [uploading, setUploading] = useState<ImageField | null>(null);
  const fileInputs = useRef<Partial<Record<ImageField, HTMLInputElement | null>>>({});

  useEffect(() => {
    setValues(initialValues);
  }, [initialValues]);

  if (isLoading) {
    return (
      <div className="flex justify-center p-12" data-testid="course-details-loading">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-amber-500 border-t-transparent" />
      </div>
    );
  }
  if (isError || !formData || !values || !initialValues) {
    return <DefaultEmptyBox message="We couldn't load this course's details. Please try again." />;
  }

  const setValue = <K extends keyof CourseDetailsValues>(field: K, value: CourseDetailsValues[K]) =>
    setValues((previous) => (previous ? { ...previous, [field]: value } : previous));
  const dirty = JSON.stringify(values) !== JSON.stringify(initialValues);
  const levelChoices = (data?.formChoices?.level ?? []).filter((choice) => choice.value);
  const languages = LANGUAGES.some((language) => language.value === values.language)
    ? LANGUAGES
    : [
        ...LANGUAGES,
        ...(values.language ? [{ value: values.language, label: values.language }] : []),
      ];
  const prerequisiteOptions = (studioCourses ?? []).filter(
    (course) => course.course_key !== courseId && (!formData.org || course.org === formData.org),
  );
  if (
    values.pre_requisite_course &&
    !prerequisiteOptions.some((course) => course.course_key === values.pre_requisite_course)
  ) {
    prerequisiteOptions.push({
      course_key: values.pre_requisite_course,
      display_name: values.pre_requisite_course,
      org: formData.org ?? '',
      number: '',
      run: '',
      archived: false,
    });
  }
  // Studio locks the pacing once the course has started.
  const started = !!formData.start_date && new Date(formData.start_date) <= new Date();
  const introVideoId = isYouTubeVideoUrl(values.intro_video)
    ? getYouTubeVideoId(values.intro_video)
    : values.intro_video.trim();

  const scheduleError = () => {
    if (!values.start_date) return 'The course must have an assigned start date.';
    if (values.enrollment_start && values.enrollment_start > values.start_date)
      return 'The course start date must be later than the enrollment start date.';
    if (values.end_date && values.end_date < values.start_date)
      return 'The course end date must be later than the course start date.';
    if (values.enrollment_end && values.end_date && values.enrollment_end > values.end_date)
      return 'The enrollment end date cannot be after the course end date.';
    if (
      values.enrollment_start &&
      values.enrollment_end &&
      values.enrollment_start > values.enrollment_end
    )
      return 'The enrollment start date cannot be after the enrollment end date.';
    return null;
  };

  const handleSave = async () => {
    if (!values.title.trim()) {
      toast.error('Please enter a course title.');
      return;
    }
    const error = scheduleError();
    if (error) {
      toast.error(error);
      return;
    }
    try {
      await updateSettings({
        courseKey: courseId,
        settings: buildSettingsPayload(formData, values),
      }).unwrap();
      toast.success('Course details saved.');
    } catch (saveError) {
      console.error('Failed to save course details:', saveError);
      toast.error('Could not save the course details. Please try again.');
    }
  };

  const handleUpload = async (field: ImageField, label: string, file: File) => {
    setUploading(field);
    try {
      const asset = await uploadAsset(file);
      setValue(field, asset.url);
      toast.success(`${label} uploaded. Save to apply it.`);
    } catch (uploadError) {
      console.error('Failed to upload the image to Studio:', uploadError);
      toast.error(
        uploadError instanceof Error && uploadError.message.startsWith('Only')
          ? uploadError.message
          : `Could not upload the ${label.toLowerCase()}. Please try again.`,
      );
    } finally {
      setUploading(null);
    }
  };

  const textInput = (field: TextField, props?: { placeholder?: string; maxLength?: number }) => (
    <Input
      id={`course-${field}`}
      value={values[field]}
      onChange={(event) => setValue(field, event.target.value)}
      {...props}
    />
  );
  const dateInput = (field: DateField) => (
    <Input
      id={`course-${field}`}
      type="datetime-local"
      value={values[field]}
      onChange={(event) => setValue(field, event.target.value)}
    />
  );
  const imageField = (field: ImageField, label: string) => (
    <Field
      id={`course-${field}`}
      label={label}
      hint="Upload a JPEG or PNG, or enter the path of an image already in this course's Files & Uploads."
    >
      <div className="flex gap-2">
        {textInput(field, { placeholder: '/asset-v1:…+type@asset+block@image.png' })}
        <input
          ref={(element) => {
            fileInputs.current[field] = element;
          }}
          type="file"
          accept={STUDIO_IMAGE_TYPES.join(',')}
          className="hidden"
          aria-label={`Upload ${label}`}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) void handleUpload(field, label, file);
          }}
        />
        <Button
          type="button"
          variant="outline"
          className="shrink-0"
          disabled={uploading !== null}
          onClick={() => fileInputs.current[field]?.click()}
        >
          {uploading === field ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
          ) : (
            <Upload className="mr-2 h-4 w-4" aria-hidden />
          )}
          {uploading === field ? 'Uploading' : 'Upload'}
        </Button>
      </div>
      <ImagePreview src={resolveLmsAssetUrl(values[field])} alt={label} />
    </Field>
  );
  const updateInstructor = (index: number, patch: Partial<Instructor>) =>
    setValue(
      'instructors',
      values.instructors.map((instructor, position) =>
        position === index ? { ...instructor, ...patch } : instructor,
      ),
    );

  return (
    <div className="space-y-6" data-testid="course-details-form">
      <Section
        id="basic"
        title="Basic Information"
        description="The nuts and bolts of your course."
      >
        <ReadOnly label="Organization" value={asString(formData.org)} />
        <ReadOnly label="Course Number" value={asString(formData.course_id)} />
        <ReadOnly label="Course Run" value={asString(formData.run)} />
        <div className="space-y-1">
          <p className="text-sm font-medium text-gray-700">Course Summary Page</p>
          <a
            href={`/platform/${tenant}/courses/${encodeURIComponent(courseId)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-sm font-medium text-amber-700 hover:text-amber-800"
          >
            View the course page
            <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          </a>
          <p className="text-xs text-gray-500">Where learners enroll in and access the course.</p>
        </div>
      </Section>

      <Section
        id="schedule"
        title="Course Schedule"
        description="Dates that control when your course can be viewed. Times are in your local timezone."
      >
        <Field id="course-start_date" label="Course Start *" hint="First day the course begins.">
          {dateInput('start_date')}
        </Field>
        <Field id="course-end_date" label="Course End" hint="Last day your course is active.">
          {dateInput('end_date')}
        </Field>
        <Field
          id="course-enrollment_start"
          label="Enrollment Start"
          hint="First day students can enroll."
        >
          {dateInput('enrollment_start')}
        </Field>
        <Field
          id="course-enrollment_end"
          label="Enrollment End"
          hint="Last day students can enroll."
        >
          {dateInput('enrollment_end')}
        </Field>
      </Section>

      <Section
        id="pacing"
        title="Course Pacing"
        description={
          started
            ? 'Course pacing cannot be changed once a course has started.'
            : 'Set the pacing for this course.'
        }
      >
        <RadioGroup
          value={values.self_paced ? 'self' : 'instructor'}
          onValueChange={(value) => setValue('self_paced', value === 'self')}
          disabled={started}
          aria-label="Course pacing"
          className="grid gap-3 md:col-span-2 md:grid-cols-2"
        >
          {[
            {
              value: 'instructor',
              title: 'Instructor-Paced',
              tip: 'Content and assignments follow the release and due dates you set.',
            },
            {
              value: 'self',
              title: 'Self-Paced',
              tip: 'Learners complete the material at any time before the course end date.',
            },
          ].map((option) => (
            <label
              key={option.value}
              htmlFor={`course-pace-${option.value}`}
              className="flex cursor-pointer items-start gap-3 rounded-md border border-gray-200 px-4 py-3 has-[[data-state=checked]]:border-amber-500 has-[[data-state=checked]]:bg-amber-50"
            >
              <RadioGroupItem
                value={option.value}
                id={`course-pace-${option.value}`}
                className="mt-0.5"
              />
              <span>
                <span className="block text-sm font-medium text-gray-900">{option.title}</span>
                <span className="block text-xs text-gray-500">{option.tip}</span>
              </span>
            </label>
          ))}
        </RadioGroup>
      </Section>

      <Section
        id="details"
        title="Course Details"
        description="Provide useful information about your course."
      >
        <Field
          id="course-language"
          label="Main Course Language"
          hint="Helps learners find courses taught in a specific language."
        >
          <Select
            value={values.language || NONE}
            onValueChange={(value) => setValue('language', value === NONE ? '' : value)}
          >
            <SelectTrigger id="course-language">
              <SelectValue placeholder="Select a language" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>Not set</SelectItem>
              {languages.map((language) => (
                <SelectItem key={language.value} value={language.value}>
                  {language.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </Section>

      <Section
        id="metadata"
        title="Course Metadata"
        description="Add additional metadata about your course."
      >
        <Field id="course-subject" label="Course Subject">
          {textInput('subject', { placeholder: 'Subject' })}
        </Field>
        <Field id="course-level" label="Course Level" hint="Select skill level.">
          <Select
            value={values.level || NONE}
            onValueChange={(value) => setValue('level', value === NONE ? '' : value)}
          >
            <SelectTrigger id="course-level">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>Not set</SelectItem>
              {levelChoices.map((choice) => (
                <SelectItem key={choice.value} value={choice.value}>
                  {choice.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field id="course-tags" label="Course Tags" hint="Press Enter or Tab to add a tag.">
          <TagsInput
            id="course-tags"
            values={values.tags}
            onChange={(tags) => setValue('tags', tags)}
            placeholder="Tags"
          />
        </Field>
        <Field id="course-topics" label="Course Topics" hint="Press Enter or Tab to add a topic.">
          <TagsInput
            id="course-topics"
            values={values.topics}
            onChange={(topics) => setValue('topics', topics)}
            placeholder="Topics"
          />
        </Field>
        <Field
          id="course-promotion"
          label="Promotion Tags"
          hint="Promotion information, e.g. featured."
          wide
        >
          <TagsInput
            id="course-promotion"
            values={values.promotion}
            onChange={(promotion) => setValue('promotion', promotion)}
            placeholder="Promotion"
          />
        </Field>
      </Section>

      <Section
        id="marketing"
        title="Introducing Your Course"
        description="Information for prospective students."
      >
        <Field
          id="course-title"
          label="Course Title *"
          hint="Displayed as the title on the course page. Limit to 50 characters."
        >
          {textInput('title', { maxLength: 100, placeholder: 'Title' })}
        </Field>
        <Field id="course-subtitle" label="Course Subtitle" hint="Limit to 150 characters.">
          {textInput('subtitle', { maxLength: 150, placeholder: 'Subtitle' })}
        </Field>
        <Field
          id="course-duration"
          label="Course Duration"
          hint="Displayed on the course page, e.g. 6 weeks."
        >
          {textInput('duration', { maxLength: 50, placeholder: 'Duration' })}
        </Field>
        <Field
          id="course-intro_video"
          label="Course Introduction Video"
          hint="Your YouTube video's ID or link."
        >
          {textInput('intro_video', { placeholder: 'YouTube video ID' })}
          {introVideoId && (
            <ImagePreview
              src={`https://img.youtube.com/vi/${encodeURIComponent(introVideoId)}/hqdefault.jpg`}
              alt="Introduction video"
            />
          )}
        </Field>
        <Field
          id="course-short_description"
          label="Course Short Description"
          hint="Shown on course cards. Limit to about 150 characters."
          wide
        >
          <Textarea
            id="course-short_description"
            rows={2}
            maxLength={300}
            value={values.short_description}
            onChange={(event) => setValue('short_description', event.target.value)}
            placeholder="Short description"
          />
        </Field>
        <Field
          id="course-description"
          label="Course Description"
          hint="Displayed on the course page. Limit to 1000 characters."
          wide
        >
          <Textarea
            id="course-description"
            rows={5}
            maxLength={5000}
            value={values.description}
            onChange={(event) => setValue('description', event.target.value)}
            placeholder="Description"
          />
        </Field>
        <Field
          id="course-overview"
          label="Course Overview"
          hint="Introductions, prerequisites and FAQs for the course page, in HTML."
          wide
        >
          <Textarea
            id="course-overview"
            rows={10}
            value={values.overview}
            onChange={(event) => setValue('overview', event.target.value)}
            className="font-mono text-xs"
            placeholder='<section class="about">…</section>'
          />
        </Field>
        {imageField('course_image_asset_path', 'Course Card Image')}
        {imageField('banner_image_asset_path', 'Course Banner Image')}
        {imageField('video_thumbnail_image_asset_path', 'Course Video Thumbnail Image')}
      </Section>

      <Section
        id="learning-outcomes"
        title="Learning Outcomes"
        description="What learners will be able to do after the course."
      >
        <div className="space-y-3 md:col-span-2" data-testid="learning-outcomes">
          {values.learning_info.map((outcome, index) => (
            <div key={index} className="flex gap-2">
              <Input
                aria-label={`Learning outcome ${index + 1}`}
                value={outcome}
                onChange={(event) =>
                  setValue(
                    'learning_info',
                    values.learning_info.map((entry, position) =>
                      position === index ? event.target.value : entry,
                    ),
                  )
                }
                placeholder="Add a learning outcome here"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={`Remove learning outcome ${index + 1}`}
                onClick={() =>
                  setValue(
                    'learning_info',
                    values.learning_info.filter((_, position) => position !== index),
                  )
                }
              >
                <Trash2 className="h-4 w-4" aria-hidden />
              </Button>
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setValue('learning_info', [...values.learning_info, ''])}
          >
            <Plus className="mr-2 h-4 w-4" aria-hidden />
            Add Outcome
          </Button>
        </div>
      </Section>

      <Section
        id="instructors"
        title="Instructor Details"
        description="Add details about the instructors for this course."
      >
        <div className="space-y-4 md:col-span-2" data-testid="instructors">
          {values.instructors.map((instructor, index) => (
            <div
              key={index}
              className="rounded-md border border-gray-200 p-4"
              data-testid="instructor"
            >
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm font-medium text-gray-900">Instructor {index + 1}</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label={`Remove instructor ${index + 1}`}
                  onClick={() =>
                    setValue(
                      'instructors',
                      values.instructors.filter((_, position) => position !== index),
                    )
                  }
                >
                  <Trash2 className="mr-2 h-4 w-4" aria-hidden />
                  Remove
                </Button>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <Field id={`instructor-${index}-name`} label="Name">
                  <Input
                    id={`instructor-${index}-name`}
                    value={instructor.name}
                    onChange={(event) => updateInstructor(index, { name: event.target.value })}
                    placeholder="Instructor Name"
                  />
                </Field>
                <Field id={`instructor-${index}-title`} label="Title">
                  <Input
                    id={`instructor-${index}-title`}
                    value={instructor.title}
                    onChange={(event) => updateInstructor(index, { title: event.target.value })}
                    placeholder="Instructor Title"
                  />
                </Field>
                <Field id={`instructor-${index}-organization`} label="Organization">
                  <Input
                    id={`instructor-${index}-organization`}
                    value={instructor.organization}
                    onChange={(event) =>
                      updateInstructor(index, { organization: event.target.value })
                    }
                    placeholder="Organization Name"
                  />
                </Field>
                <Field
                  id={`instructor-${index}-image`}
                  label="Photo"
                  hint="Path of a JPEG or PNG in Files & Uploads."
                >
                  <Input
                    id={`instructor-${index}-image`}
                    value={instructor.image}
                    onChange={(event) => updateInstructor(index, { image: event.target.value })}
                    placeholder="Instructor Photo URL"
                  />
                </Field>
                <Field id={`instructor-${index}-bio`} label="Biography" wide>
                  <Textarea
                    id={`instructor-${index}-bio`}
                    rows={3}
                    value={instructor.bio}
                    onChange={(event) => updateInstructor(index, { bio: event.target.value })}
                    placeholder="Instructor Biography"
                  />
                </Field>
              </div>
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setValue('instructors', [...values.instructors, { ...EMPTY_INSTRUCTOR }])
            }
          >
            <Plus className="mr-2 h-4 w-4" aria-hidden />
            Add Instructor
          </Button>
        </div>
      </Section>

      <Section
        id="requirements"
        title="Requirements"
        description="Expectations of students taking this course."
      >
        <Field
          id="course-effort"
          label="Hours of Effort per Week"
          hint="Time spent on all course work, as HH:MM."
        >
          {textInput('effort', { placeholder: 'HH:MM' })}
        </Field>
        <Field
          id="course-prerequisite"
          label="Prerequisite Course"
          hint="A course students must complete before beginning this one."
        >
          <Select
            value={values.pre_requisite_course || NONE}
            onValueChange={(value) => setValue('pre_requisite_course', value === NONE ? '' : value)}
          >
            <SelectTrigger id="course-prerequisite">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>None</SelectItem>
              {prerequisiteOptions.map((course) => (
                <SelectItem key={course.course_key} value={course.course_key}>
                  {course.display_name || course.course_key}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </Section>

      <Section
        id="agent"
        title="Agent & Content Mode"
        description="Configure the course agent, visibility, and content modes."
      >
        <Field id="course-mentor_uuid" label="Course Agent ID" hint="Enter agent unique ID." wide>
          {textInput('mentor_uuid', { placeholder: 'Agent ID' })}
        </Field>
        {AGENT_FLAGS.map(({ field, label, hint, audience, audienceLabel }) => (
          <div key={field} className="space-y-3 md:col-span-2">
            <label
              htmlFor={`course-${field}`}
              className="flex cursor-pointer items-start gap-3 rounded-md border border-gray-200 px-4 py-3 has-[[data-state=checked]]:border-amber-500 has-[[data-state=checked]]:bg-amber-50"
            >
              <Checkbox
                id={`course-${field}`}
                checked={values[field]}
                onCheckedChange={(checked) => setValue(field, checked === true)}
                className="mt-0.5"
              />
              <span>
                <span className="block text-sm font-medium text-gray-900">{label}</span>
                <span className="block text-xs text-gray-500">{hint}</span>
              </span>
            </label>
            {audience && values[field] && (
              <Field
                id={`course-${audience}`}
                label={audienceLabel ?? ''}
                hint={`Choose which users ${label.replace('Enable ', '')} applies to.`}
              >
                <AudienceSelect
                  id={`course-${audience}`}
                  values={values[audience]}
                  onChange={(next) => setValue(audience, next)}
                />
              </Field>
            )}
          </div>
        ))}
      </Section>

      <div className="sticky bottom-0 -mx-6 flex justify-end gap-2 border-t border-gray-200 bg-white/95 px-6 py-3 backdrop-blur">
        <Button
          type="button"
          variant="outline"
          onClick={() => setValues(initialValues)}
          disabled={!dirty || saving}
        >
          <Undo2 className="mr-2 h-4 w-4" aria-hidden />
          Discard Changes
        </Button>
        <Button
          type="button"
          onClick={() => void handleSave()}
          disabled={!dirty || saving}
          className="bg-gradient-to-r from-[var(--button-primary-gradient-from)] to-[var(--button-primary-gradient-to)] text-[var(--button-primary-text)] transition-opacity hover:opacity-[var(--button-primary-hover-opacity)]"
        >
          {saving ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Save className="mr-2 h-4 w-4" />
          )}
          Save Changes
        </Button>
      </div>
    </div>
  );
}
