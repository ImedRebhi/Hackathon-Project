library waste_connect_app;

import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:intl/intl.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import 'package:qr_flutter/qr_flutter.dart';
import 'package:shared_preferences/shared_preferences.dart';

part 'src/core/app_core.dart';
part 'src/widgets/common_widgets.dart';
part 'src/features/auth/auth_screen.dart';
part 'src/features/merchant/merchant_home.dart';
part 'src/features/ramasseur/ramasseur_home.dart';
