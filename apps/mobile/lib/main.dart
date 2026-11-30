import 'dart:convert';
import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:http/http.dart' as http;
import 'package:image_picker/image_picker.dart';
import 'package:share_plus/share_plus.dart';

import 'background_removal.dart';

const api = 'http://localhost:4000/api';

void main() => runApp(const StatusApp());

class StatusApp extends StatelessWidget {
  const StatusApp({super.key});

  @override
  Widget build(BuildContext context) => MaterialApp(
        title: 'Status Studio',
        debugShowCheckedModeBanner: false,
        theme: ThemeData(
          colorScheme: ColorScheme.fromSeed(
            seedColor: const Color(0xffe9bd63),
            brightness: Brightness.dark,
          ),
          useMaterial3: true,
        ),
        home: const LoginPage(),
      );
}

class LoginPage extends StatefulWidget {
  const LoginPage({super.key});

  @override
  State<LoginPage> createState() => _LoginPageState();
}

class _LoginPageState extends State<LoginPage> {
  final phone = TextEditingController();

  @override
  void dispose() {
    phone.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        body: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 420),
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'STATUS STUDIO',
                    style: TextStyle(fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 20),
                  const Text(
                    'Your status library',
                    style: TextStyle(fontSize: 30, fontWeight: FontWeight.bold),
                  ),
                  const Text(
                      'Sign in to browse Telugu and Hindi status content.'),
                  const SizedBox(height: 20),
                  TextField(
                    controller: phone,
                    keyboardType: TextInputType.phone,
                    decoration: const InputDecoration(
                      labelText: 'Mobile number',
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 12),
                  FilledButton(
                    onPressed: () {
                      if (phone.text.trim().length < 8) return;
                      Navigator.pushReplacement(
                        context,
                        MaterialPageRoute(
                          builder: (_) => LibraryPage(phone: phone.text.trim()),
                        ),
                      );
                    },
                    child: const Text('Continue with test login'),
                  ),
                  const Text(
                    'Demo login only. Firebase OTP is required before production.',
                    style: TextStyle(fontSize: 11),
                  ),
                ],
              ),
            ),
          ),
        ),
      );
}

class LibraryPage extends StatefulWidget {
  final String phone;

  const LibraryPage({super.key, required this.phone});

  @override
  State<LibraryPage> createState() => _LibraryPageState();
}

class _LibraryPageState extends State<LibraryPage> {
  String lang = 'TE';
  List<Map<String, dynamic>> items = [];
  bool loading = true;
  String? loadError;

  @override
  void initState() {
    super.initState();
    load();
  }

  Future<void> load() async {
    try {
      final response = await http.get(Uri.parse('$api/content?language=$lang'));
      if (response.statusCode != 200) {
        throw Exception('Content request failed (${response.statusCode}).');
      }
      final data = jsonDecode(response.body);
      if (data is! List)
        throw const FormatException('Invalid content response.');
      if (!mounted) return;
      setState(() {
        items = data.cast<Map<String, dynamic>>();
        loading = false;
        loadError = null;
      });
    } catch (error) {
      if (!mounted) return;
      setState(() {
        items = _sampleItems.where((item) => item['language'] == lang).toList();
        loading = false;
        loadError = 'Could not load live content. Showing demo examples.';
      });
    }
  }

  static const _sampleItems = <Map<String, dynamic>>[
    {
      'id': 'demo-1',
      'titleTe': 'శుభోదయం',
      'titleHi': 'सुप्रभात',
      'category': 'Good Morning',
      'language': 'TE',
      'type': 'IMAGE',
      'isFree': true,
      'status': 'LIVE',
    },
    {
      'id': 'demo-2',
      'titleTe': 'ప్రేరణ',
      'titleHi': 'प्रेरणा',
      'category': 'Motivation',
      'language': 'HI',
      'type': 'IMAGE',
      'isFree': false,
      'status': 'LIVE',
    },
  ];

  String _titleFor(Map<String, dynamic> item) =>
      (lang == 'TE' ? item['titleTe'] : item['titleHi'])?.toString() ??
      item['title']?.toString() ??
      'Status';

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(
          title: const Text('Status Studio'),
          actions: [
            DropdownButton<String>(
              value: lang,
              items: const [
                DropdownMenuItem(value: 'TE', child: Text('తెలుగు')),
                DropdownMenuItem(value: 'HI', child: Text('हिन्दी')),
              ],
              onChanged: (value) {
                if (value == null) return;
                setState(() {
                  lang = value;
                  loading = true;
                });
                load();
              },
            ),
            const SizedBox(width: 12),
          ],
        ),
        body: loading
            ? const Center(child: CircularProgressIndicator())
            : ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  Text('Welcome ${widget.phone}'),
                  const SizedBox(height: 8),
                  const Text(
                    'Choose a status → Add your photo or name → Preview → Download / share',
                  ),
                  if (loadError != null) ...[
                    const SizedBox(height: 12),
                    Text(loadError!,
                        style: TextStyle(
                            color: Theme.of(context).colorScheme.error)),
                  ],
                  const SizedBox(height: 16),
                  for (final item in items)
                    _StatusCard(
                      item: item,
                      title: _titleFor(item),
                      onPersonalise: () {
                        if (item['type'] == 'VIDEO') {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              content: Text(
                                  'Video editing and export are not available in this test build.'),
                            ),
                          );
                          return;
                        }
                        Navigator.push(
                          context,
                          MaterialPageRoute(
                            builder: (_) => PersonalisationPage(
                              item: item,
                              language: lang,
                              title: _titleFor(item),
                            ),
                          ),
                        );
                      },
                    ),
                ],
              ),
      );
}

class _StatusCard extends StatelessWidget {
  final Map<String, dynamic> item;
  final String title;
  final VoidCallback onPersonalise;

  const _StatusCard({
    required this.item,
    required this.title,
    required this.onPersonalise,
  });

  @override
  Widget build(BuildContext context) {
    final mediaUrl = item['mediaUrl'] as String?;
    final isVideo = item['type'] == 'VIDEO';

    return Card(
      margin: const EdgeInsets.only(bottom: 16),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          AspectRatio(
            aspectRatio: 16 / 9,
            child: mediaUrl != null && !isVideo
                ? Image.network(
                    mediaUrl,
                    fit: BoxFit.cover,
                    errorBuilder: (_, __, ___) => const Center(
                      child: Icon(Icons.broken_image_outlined, size: 42),
                    ),
                  )
                : Center(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(
                            isVideo
                                ? Icons.play_circle_outline
                                : Icons.image_outlined,
                            size: 44),
                        const SizedBox(height: 8),
                        Text(title, textAlign: TextAlign.center),
                      ],
                    ),
                  ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
            child: Wrap(
              alignment: WrapAlignment.spaceBetween,
              crossAxisAlignment: WrapCrossAlignment.center,
              spacing: 12,
              runSpacing: 8,
              children: [
                Text(
                  '${item['category'] ?? 'General'} · ${item['type'] ?? 'IMAGE'} · ${(item['isFree'] ?? false) ? 'FREE' : 'PREMIUM'}',
                ),
                FilledButton(
                  onPressed: onPersonalise,
                  child: const Text('Personalise'),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class PersonalisationPage extends StatefulWidget {
  final Map<String, dynamic> item;
  final String language;
  final String title;

  const PersonalisationPage({
    super.key,
    required this.item,
    required this.language,
    required this.title,
  });

  @override
  State<PersonalisationPage> createState() => _PersonalisationPageState();
}

class _PersonalisationPageState extends State<PersonalisationPage> {
  final _previewKey = GlobalKey();
  final _nameController = TextEditingController(text: 'Your Name');
  final _picker = ImagePicker();
  Uint8List? _sourcePhoto;
  Uint8List? _photo;
  bool _removeBackground = true;
  bool _processingPhoto = false;
  bool _exporting = false;
  String? _backgroundError;
  String? _exportError;
  int _photoTask = 0;
  double _nameSize = 24;
  double _photoSize = 0.18;
  Offset _namePosition = const Offset(0.5, 0.76);
  Offset _photoPosition = const Offset(0.78, 0.5);
  BoxFit _mediaFit = BoxFit.cover;

  bool get _isVideo => widget.item['type'] == 'VIDEO';

  @override
  void dispose() {
    _nameController.dispose();
    super.dispose();
  }

  Future<void> _pickPhoto() async {
    try {
      final file = await _picker.pickImage(
        source: ImageSource.gallery,
        maxWidth: 1280,
        maxHeight: 1280,
      );
      if (file == null) return;
      final bytes = await file.readAsBytes();
      if (!mounted) return;
      final task = ++_photoTask;
      setState(() {
        _sourcePhoto = bytes;
        _photo = _removeBackground ? null : bytes;
        _processingPhoto = _removeBackground;
        _backgroundError = null;
      });
      if (_removeBackground) {
        await _processPhoto(bytes, file.mimeType ?? 'image/jpeg', task);
      }
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _processingPhoto = false;
        _backgroundError =
            'Could not open or process the selected photo: $error';
      });
    }
  }

  Future<void> _processPhoto(Uint8List bytes, String mimeType, int task) async {
    try {
      final cutout = await removePhotoBackground(bytes, mimeType: mimeType);
      if (!mounted || task != _photoTask) return;
      setState(() {
        _photo = cutout;
        _processingPhoto = false;
        _backgroundError = null;
      });
    } catch (error) {
      if (!mounted || task != _photoTask) return;
      setState(() {
        _photo = bytes;
        _processingPhoto = false;
        _backgroundError =
            'Automatic background removal failed; the original photo is shown. $error';
      });
    }
  }

  Future<void> _setBackgroundRemoval(bool enabled) async {
    setState(() {
      _removeBackground = enabled;
      _backgroundError = null;
    });
    final source = _sourcePhoto;
    if (source == null) return;

    final task = ++_photoTask;
    if (!enabled) {
      setState(() {
        _photo = source;
        _processingPhoto = false;
      });
      return;
    }

    setState(() {
      _photo = null;
      _processingPhoto = true;
    });
    await _processPhoto(source, 'image/jpeg', task);
  }

  void _removePhoto() {
    _photoTask++;
    setState(() {
      _sourcePhoto = null;
      _photo = null;
      _processingPhoto = false;
      _backgroundError = null;
    });
  }

  void _moveName(DragUpdateDetails details, double width, double height) {
    setState(() {
      _namePosition = Offset(
        (_namePosition.dx + details.delta.dx / width).clamp(0.0, 1.0),
        (_namePosition.dy + details.delta.dy / height).clamp(0.0, 1.0),
      );
    });
  }

  void _movePhoto(DragUpdateDetails details, double width, double height) {
    setState(() {
      _photoPosition = Offset(
        (_photoPosition.dx + details.delta.dx / width).clamp(0.0, 1.0),
        (_photoPosition.dy + details.delta.dy / height).clamp(0.0, 1.0),
      );
    });
  }

  Future<void> _exportStory() async {
    if (!kDebugMode || _isVideo || _exporting) return;
    setState(() {
      _exporting = true;
      _exportError = null;
    });
    try {
      final renderObject = _previewKey.currentContext?.findRenderObject();
      if (renderObject is! RenderRepaintBoundary) {
        throw StateError('The story preview is not ready yet.');
      }
      final size = renderObject.size;
      final image = await renderObject.toImage(pixelRatio: 1080 / size.width);
      try {
        final data = await image.toByteData(format: ui.ImageByteFormat.png);
        if (data == null)
          throw StateError('Could not encode the story as PNG.');
        final bytes = data.buffer.asUint8List();
        await SharePlus.instance.share(
          ShareParams(
            files: [
              XFile.fromData(
                bytes,
                mimeType: 'image/png',
                name: 'status-story.png',
              ),
            ],
            title: 'Status story',
            text: 'Status Studio test export',
            downloadFallbackEnabled: true,
          ),
        );
      } finally {
        image.dispose();
      }
    } catch (error) {
      if (mounted)
        setState(() => _exportError = 'Could not export this story: $error');
    } finally {
      if (mounted) setState(() => _exporting = false);
    }
  }

  Widget _buildStage() => RepaintBoundary(
        key: _previewKey,
        child: AspectRatio(
          aspectRatio: 9 / 16,
          child: LayoutBuilder(
            builder: (context, constraints) {
              final width = constraints.maxWidth;
              final height = constraints.maxHeight;
              final mediaUrl = widget.item['mediaUrl'] as String?;
              return ClipRRect(
                borderRadius: BorderRadius.circular(16),
                child: Stack(
                  clipBehavior: Clip.hardEdge,
                  children: [
                    Positioned.fill(
                      child: mediaUrl != null && !_isVideo
                          ? Image.network(
                              mediaUrl,
                              fit: _mediaFit,
                              errorBuilder: (_, __, ___) => _placeholder(),
                            )
                          : _placeholder(),
                    ),
                    Positioned(
                      left: _namePosition.dx * width,
                      top: _namePosition.dy * height,
                      child: FractionalTranslation(
                        translation: const Offset(-0.5, -0.5),
                        child: GestureDetector(
                          onPanUpdate: (details) =>
                              _moveName(details, width, height),
                          child: ConstrainedBox(
                            constraints: BoxConstraints(maxWidth: width * 0.9),
                            child: Text(
                              _nameController.text,
                              textAlign: TextAlign.center,
                              style: TextStyle(
                                color: Colors.white,
                                fontSize: _nameSize,
                                fontWeight: FontWeight.bold,
                                shadows: const [
                                  Shadow(
                                      color: Colors.black,
                                      blurRadius: 8,
                                      offset: Offset(0, 2)),
                                ],
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                    if (_photo case final photo?)
                      Positioned(
                        left: _photoPosition.dx * width,
                        top: _photoPosition.dy * height,
                        child: FractionalTranslation(
                          translation: const Offset(-0.5, -0.5),
                          child: GestureDetector(
                            onPanUpdate: (details) =>
                                _movePhoto(details, width, height),
                            child: ClipOval(
                              child: Container(
                                width: width * _photoSize,
                                height: width * _photoSize,
                                decoration: BoxDecoration(
                                  border:
                                      Border.all(color: Colors.white, width: 2),
                                  shape: BoxShape.circle,
                                ),
                                child: Image.memory(photo, fit: BoxFit.cover),
                              ),
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
              );
            },
          ),
        ),
      );

  Widget _placeholder() => Container(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            colors: [Color(0xff24446a), Color(0xff67416c)],
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
          ),
        ),
        alignment: Alignment.center,
        padding: const EdgeInsets.all(20),
        child: Text(
          _isVideo
              ? 'Video preview is not available in this test build.'
              : widget.title,
          textAlign: TextAlign.center,
          style: const TextStyle(fontSize: 24, fontWeight: FontWeight.bold),
        ),
      );

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(
          title: Text(_step == 1 ? 'Personalise' : 'Preview your story'),
          actions: [
            Padding(
              padding: const EdgeInsets.only(right: 16),
              child: Center(child: Text('STEP $_step OF 2')),
            ),
          ],
        ),
        body: LayoutBuilder(
          builder: (context, constraints) {
            final stageWidth = math.min(380.0, constraints.maxWidth);
            return SingleChildScrollView(
              padding: const EdgeInsets.all(16),
              child: Center(
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 760),
                  child: _step == 1
                      ? _buildEditor(stageWidth)
                      : _buildReview(stageWidth),
                ),
              ),
            );
          },
        ),
      );

  int _step = 1;

  Widget _buildEditor(double stageWidth) => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const Text(
            'Drag your name or photo on the preview to position it.',
            style: TextStyle(color: Colors.white70),
          ),
          const SizedBox(height: 12),
          Center(child: SizedBox(width: stageWidth, child: _buildStage())),
          const SizedBox(height: 20),
          TextField(
            controller: _nameController,
            onChanged: (_) => setState(() {}),
            decoration: const InputDecoration(
              labelText: 'Your name / text',
              border: OutlineInputBorder(),
            ),
          ),
          const SizedBox(height: 12),
          OutlinedButton.icon(
            onPressed: _processingPhoto ? null : _pickPhoto,
            icon: const Icon(Icons.add_photo_alternate_outlined),
            label: Text(
                _sourcePhoto == null ? 'Add your photo' : 'Replace your photo'),
          ),
          SwitchListTile(
            contentPadding: EdgeInsets.zero,
            title: const Text('Automatically remove photo background'),
            subtitle: const Text(
                'On by default for person photos. The original is kept if you turn this off.'),
            value: _removeBackground,
            onChanged: _setBackgroundRemoval,
          ),
          if (_processingPhoto) ...[
            const LinearProgressIndicator(),
            const SizedBox(height: 8),
            const Text('Removing photo background in your browser…'),
          ],
          if (_backgroundError != null)
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: Text(
                _backgroundError!,
                style: TextStyle(color: Theme.of(context).colorScheme.error),
              ),
            ),
          if (_photo != null)
            Wrap(
              crossAxisAlignment: WrapCrossAlignment.center,
              spacing: 12,
              children: [
                const Text('Photo size'),
                SizedBox(
                  width: 220,
                  child: Slider(
                    value: _photoSize * 100,
                    min: 8,
                    max: 40,
                    onChanged: (value) =>
                        setState(() => _photoSize = value / 100),
                  ),
                ),
                Text('${(_photoSize * 100).round()}%'),
                TextButton(
                    onPressed: _removePhoto, child: const Text('Remove photo')),
              ],
            ),
          Row(
            children: [
              const Text('Name size'),
              Expanded(
                child: Slider(
                  value: _nameSize,
                  min: 12,
                  max: 48,
                  onChanged: (value) => setState(() => _nameSize = value),
                ),
              ),
              Text('${_nameSize.round()}'),
            ],
          ),
          DropdownButtonFormField<BoxFit>(
            initialValue: _mediaFit,
            decoration: const InputDecoration(
              labelText: 'Landscape status in portrait story',
              border: OutlineInputBorder(),
            ),
            items: const [
              DropdownMenuItem(
                  value: BoxFit.cover, child: Text('Fill story (crop edges)')),
              DropdownMenuItem(
                  value: BoxFit.contain,
                  child: Text('Fit whole status (may leave space)')),
            ],
            onChanged: (value) {
              if (value != null) setState(() => _mediaFit = value);
            },
          ),
          const SizedBox(height: 16),
          FilledButton(
            onPressed:
                _processingPhoto ? null : () => setState(() => _step = 2),
            child: const Text('Next: preview story'),
          ),
        ],
      );

  Widget _buildReview(double stageWidth) => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const Text(
            'Portrait preview · 9:16 · WhatsApp Status / Stories format',
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 12),
          Center(child: SizedBox(width: stageWidth, child: _buildStage())),
          const SizedBox(height: 16),
          if (_isVideo)
            const Text(
              'Video editing and MP4 export are not available in this test build. Choose an image status to test PNG download/share.',
              textAlign: TextAlign.center,
            ),
          if (!kDebugMode)
            const Text(
                'Downloads and sharing require a verified eligible subscription.'),
          if (_exportError != null)
            Padding(
              padding: const EdgeInsets.only(top: 8),
              child: Text(
                _exportError!,
                style: TextStyle(color: Theme.of(context).colorScheme.error),
                textAlign: TextAlign.center,
              ),
            ),
          const SizedBox(height: 12),
          Wrap(
            alignment: WrapAlignment.center,
            spacing: 12,
            runSpacing: 8,
            children: [
              OutlinedButton(
                onPressed: () => setState(() => _step = 1),
                child: const Text('Back to edit'),
              ),
              FilledButton.icon(
                onPressed: kDebugMode && !_isVideo && !_exporting
                    ? _exportStory
                    : null,
                icon: _exporting
                    ? const SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(strokeWidth: 2))
                    : const Icon(Icons.ios_share),
                label: Text(_exporting
                    ? 'Preparing PNG…'
                    : 'Download / share test PNG'),
              ),
            ],
          ),
          if (kDebugMode && !_isVideo)
            const Padding(
              padding: EdgeInsets.only(top: 8),
              child: Text(
                'Debug test export saves a 9:16 PNG. Production export will require server-verified entitlement.',
                textAlign: TextAlign.center,
                style: TextStyle(color: Colors.white70),
              ),
            ),
        ],
      );
}
