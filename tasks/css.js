var finished = require('stream/promises').finished,
    gulp = require('gulp'),
    rename = require('gulp-rename'),
    sass = require('gulp-sass')(require('sass')),
    postcss = require('gulp-postcss'),
    autoprefixer = require('autoprefixer')({ overrideBrowserslist: ['last 2 versions'] }),
    clone = require('gulp-clone'),
    minify = require('gulp-clean-css'),
    concat = require('gulp-concat');

module.exports = function () {
    var stream = gulp.src('src/sass/*.scss')
        .pipe(concat('datepicker.scss'))
        .pipe(sass().on('error', sass.logError))
        .pipe(postcss([autoprefixer]));

    var min = stream.pipe(clone())
        .pipe(minify())
        .pipe(rename('datepicker.min.css'))
        .pipe(gulp.dest('dist/css'));

    var full = stream.pipe(clone())
        .pipe(rename('datepicker.css'))
        .pipe(gulp.dest('dist/css'));

    // gulp 4+ waits on the returned promise
    return Promise.all([finished(min), finished(full)]);
};