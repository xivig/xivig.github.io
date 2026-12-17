<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\File;

class ModuleServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $modulesPath = base_path('Modules');

        if (!File::isDirectory($modulesPath)) {
            return;
        }

        $modules = File::directories($modulesPath);

        foreach ($modules as $modulePath) {
            $moduleName = basename($modulePath);
            
            // Dynamically register the module's custom service provider if it exists
            $providerClass = "Modules\\{$moduleName}\\Providers\\{$moduleName}ServiceProvider";
            if (class_exists($providerClass)) {
                $this->app->register($providerClass);
            }
        }
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $modulesPath = base_path('Modules');

        if (!File::isDirectory($modulesPath)) {
            return;
        }

        $modules = File::directories($modulesPath);

        foreach ($modules as $modulePath) {
            $moduleName = basename($modulePath);
            $lowerModuleName = strtolower($moduleName);

            // Load routes
            $webRoute = $modulePath . '/Routes/web.php';
            if (File::exists($webRoute)) {
                Route::middleware('web')
                    ->group($webRoute);
            }

            $apiRoute = $modulePath . '/Routes/api.php';
            if (File::exists($apiRoute)) {
                Route::middleware('api')
                    ->prefix('api')
                    ->group($apiRoute);
            }

            // Load migrations
            $migrationPath = $modulePath . '/Database/Migrations';
            if (File::isDirectory($migrationPath)) {
                $this->loadMigrationsFrom($migrationPath);
            }

            // Load views
            $viewPath = $modulePath . '/Resources/views';
            if (File::isDirectory($viewPath)) {
                $this->loadViewsFrom($viewPath, $lowerModuleName);
            }

            // Load translations
            $translationPath = $modulePath . '/Resources/lang';
            if (File::isDirectory($translationPath)) {
                $this->loadTranslationsFrom($translationPath, $lowerModuleName);
            }
        }
    }
}
