<?php
session_start();
unset($_SESSION['test']);
echo $_SESSION['test'] ?? '';
session_destroy();
