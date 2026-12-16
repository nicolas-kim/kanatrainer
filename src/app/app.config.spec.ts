import { ApplicationInitStatus } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FaviconThemeService } from './@core/services/favicon-theme.service';
import { appConfig } from './app.config';

describe('appConfig', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should keep the favicon in step with the colour scheme from startup', async () => {
    // Arrange
    const start = jest.spyOn(FaviconThemeService.prototype, 'start').mockImplementation(() => {});
    TestBed.configureTestingModule({ providers: appConfig.providers });

    // Act
    await TestBed.inject(ApplicationInitStatus).donePromise;

    // Assert
    expect(start).toHaveBeenCalledTimes(1);
  });
});
